import {
  findTopic, type Insight, INSIGHT_MIN_QUESTIONS, type InsightStats, type Reason, REASONS, subjectLabel, addDays,
} from '@telafi/shared';
import { z } from 'zod';
import { assertAiAllowed } from './access.ts';
import { askModel, jobFailed } from './ai.ts';
import { chartsOf } from './charts.ts';
import { type Db, one, pool, rows } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { log } from './log.ts';
import { enqueue } from './queue.ts';
import { plan } from './users.ts';

type Week = { reason: Reason; topic_id: string; n: number };
const zero = () => Object.fromEntries(REASONS.map((r) => [r, 0])) as Record<Reason, number>;

/** Bütün sayılar buradan gelir; modele yalnızca özetleri gider ve yazdığı sayı kullanılmaz. */
async function weekStats(db: Db, userId: string) {
  const u = await one<{ time_zone: string; monday: string }>(db, "select time_zone, to_char(date_trunc('week', now() at time zone time_zone), 'YYYY-MM-DD') as monday from users where id = $1", [userId]);
  if (!u) throw new ApiFail('unauthorized');
  const week = (start: string) => rows<Week>(db, `select reason, topic_id, count(*)::int as n from questions
    where user_id = $1 and status = 'active' and (confirmed_at at time zone $2)::date >= $3::date and (confirmed_at at time zone $2)::date < $3::date + 7
    group by 1, 2`, [userId, u.time_zone, start]);
  const sum = (w: Week[]) => w.reduce((a, r) => a + r.n, 0);
  let weekStart = u.monday, cur = await week(weekStart);
  if (sum(cur) < INSIGHT_MIN_QUESTIONS) {
    // Hafta başında ekran boş kalmasın: yeterli soru birikene kadar geçen haftanın özeti durur.
    const before = await week(addDays(weekStart, -7));
    if (sum(before) >= INSIGHT_MIN_QUESTIONS) { weekStart = addDays(weekStart, -7); cur = before; }
  }
  const reasons = zero();
  for (const r of cur) reasons[r.reason] += r.n;
  const all = (await rows<{ topic_id: string; filled: number; total: number }>(db, `select topic_id, count(*) filter (where filled)::int as filled, count(*)::int as total
    from questions where user_id = $1 and status = 'active' group by 1`, [userId])).map((r) => ({ topicId: r.topic_id, open: r.total - r.filled, filled: r.filled, total: r.total }));
  const back = all.filter((t) => t.filled >= 2 && t.filled / t.total >= 0.5).sort((a, b) => b.filled / b.total - a.filled / a.total || b.filled - a.filled)[0];
  const stats: InsightStats = {
    total: sum(cur), reasons,
    topics: all.filter((t) => t.open > 0).sort((a, b) => b.open - a.open || a.topicId.localeCompare(b.topicId)).slice(0, 10),
    recovered: back ? { topicId: back.topicId, filled: back.filled, total: back.total } : null,
  };
  return { weekStart, cur, stats };
}

async function charts(userId: string) {
  const u = await one<{ time_zone: string; today: string; monday: string }>(pool, `select time_zone, to_char(now() at time zone time_zone, 'YYYY-MM-DD') as today,
    to_char(date_trunc('week', now() at time zone time_zone), 'YYYY-MM-DD') as monday from users where id = $1`, [userId]);
  if (!u) throw new ApiFail('unauthorized');
  const [questions, answers] = await Promise.all([
    rows<{ id: string; day: string }>(pool, "select id, to_char(confirmed_at at time zone $2, 'YYYY-MM-DD') as day from questions where user_id = $1 and status = 'active' and confirmed_at is not null", [userId, u.time_zone]),
    rows<{ id: string; day: string; correct: boolean }>(pool, `select a.question_id as id, to_char(a.at at time zone $2, 'YYYY-MM-DD') as day, a.correct
      from attempts a join questions q on q.id = a.question_id where a.user_id = $1 and q.user_id = $1 and q.status = 'active' order by a.at, a.id`, [userId, u.time_zone]),
  ]);
  return chartsOf(questions, answers, u.today, u.monday);
}

type Subject = { id: string; label: string; total: number; reasons: Record<Reason, number>; topics: Map<string, number> };
function bySubject(cur: Week[]) {
  const out = new Map<string, Subject>();
  for (const r of cur) {
    const p = findTopic(r.topic_id);
    if (!p) continue;
    const s = out.get(p.subject.id) ?? { id: p.subject.id, label: subjectLabel(p), total: 0, reasons: zero(), topics: new Map() };
    s.total += r.n;
    s.reasons[r.reason] += r.n;
    s.topics.set(p.topic.name, (s.topics.get(p.topic.name) ?? 0) + r.n);
    out.set(s.id, s);
  }
  return [...out.values()].sort((a, b) => b.total - a.total);
}

/** Tablo belirgin biçimde değişmedikçe model yeniden çağrılmaz: neden sırası, öne çıkan dersler ve beşer soruluk adımlar. */
const hashOf = (cur: Week[], stats: InsightStats, plus: boolean) => {
  const order = REASONS.filter((r) => stats.reasons[r]).sort((a, b) => stats.reasons[b] - stats.reasons[a]).join('>');
  return `${plus ? 'p' : 'f'}|${Math.floor(stats.total / 5)}|${order}|${bySubject(cur).slice(0, 3).map((s) => s.id).join(',')}`;
};

export async function getInsight(userId: string): Promise<Insight> {
  const [{ weekStart, cur, stats }, p, drawn] = await Promise.all([weekStats(pool, userId), plan(pool, userId), charts(userId)]);
  const enough = stats.total >= INSIGHT_MIN_QUESTIONS;
  const plus = p.plan === 'plus';
  const empty: Insight = { weekStart, enough, stats, charts: { ...drawn, memory: plus ? drawn.memory : null }, sentence: null, subjects: [] };
  if (!enough) return empty;
  const hash = hashOf(cur, stats, plus);
  // Satırı alan istek işi kuyruğa koyar; aynı anda gelen ikinci istek yeniden koymaz.
  const claimed = await assertAiAllowed(pool, userId).then(() => true, () => false) && await one(pool, `
    insert into insights (user_id, week_start, stats_hash) values ($1,$2,$3)
    on conflict (user_id, week_start) do update set stats_hash = $3, tried_at = now()
      where insights.stats_hash <> $3 or (insights.sentence is null and insights.tried_at < now() - interval '1 hour')
    returning user_id`, [userId, weekStart, hash]);
  if (claimed) await enqueue('insight', { userId });
  const row = await one(pool, 'select sentence, subjects from insights where user_id = $1 and week_start = $2', [userId, weekStart]);
  return { ...empty, sentence: row?.sentence ?? null, subjects: plus ? (row?.subjects ?? []) : [] };
}

export const zInsight = z.object({ sentence: z.string(), subjects: z.array(z.object({ subjectId: z.string(), sentence: z.string() })) });
const SYSTEM = `You write the weekly note in a student's exam mistake notebook, in Turkish, addressing the student informally.

You get counts of the questions they got wrong this week, by reason and by topic. The reasons are what the student marked:
bilgi = did not know the topic, islem = calculation slip, dikkat = misread the question, sure = ran out of time.

Return:
- sentence: the one pattern that matters most, as one plain sentence of at most 90 characters. Say what the pattern means for how they should study.
- subjects: for each subject in the input that has an id, one sentence of at most 140 characters with a concrete next step based on its topics and reasons. Copy the id exactly.

Never write a number, digit or percentage; the app shows them itself. No praise, blame, greeting, emoji or promise about exam results. Do not invent anything that is not in the counts. Keep Turkish topic and subject names as they are.`;

const clean = (s: string, max: number) => {
  const v = s.trim();
  return v && v.length <= max && !/[\d٠-٩%]/.test(v) ? v : null;
};

export async function insightJob(userId: string) {
  const { weekStart, cur, stats } = await weekStats(pool, userId);
  if (stats.total < INSIGHT_MIN_QUESTIONS) return;
  const plus = (await plan(pool, userId)).plan === 'plus';
  const subjects = bySubject(cur);
  const line = (r: Record<Reason, number>) => REASONS.filter((k) => r[k]).map((k) => `${k} ${r[k]}`).join(', ');
  const detailed = plus ? subjects.filter((s) => s.total >= 3).slice(0, 6) : [];
  const text = [
    `All: ${stats.total} (${line(stats.reasons)})`,
    ...subjects.slice(0, 8).map((s) => `${detailed.includes(s) ? `[id: ${s.id}] ` : ''}${s.label}: ${s.total} (${line(s.reasons)}). Topics: ${[...s.topics].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, c]) => `${n} ${c}`).join(', ')}`),
  ].join('\n');
  try {
    const r = await askModel(userId, 'insight', {
      model: env.AI_TEXT_MODEL, system: SYSTEM, schema: zInsight, maxTokens: 8000, effort: 'low', content: [{ type: 'text', text }],
    });
    const known = new Set(detailed.map((s) => s.id));
    const list = r.subjects.flatMap((s) => {
      const sentence = known.delete(s.subjectId) ? clean(s.sentence, 260) : null;
      return sentence ? [{ subjectId: s.subjectId, sentence }] : [];
    });
    await pool.query('update insights set sentence = $3, subjects = $4, created_at = now() where user_id = $1 and week_start = $2',
      [userId, weekStart, clean(r.sentence, 180), JSON.stringify(list)]);
  } catch (e) {
    log('error', 'insight_failed', { message: (e as Error).message });
    await jobFailed('insight', e, userId);
  }
}
