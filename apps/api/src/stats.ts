import { createPublicKey, verify } from 'node:crypto';
import { type Exam, LIMITS, PRODUCTS } from '@telafi/shared';
import { z } from 'zod';
import { one, pool, rows } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { APPLE_NET } from './mail.ts';
import type { SaleEvent } from './summary.ts';
import { MONTH_START, plusQuestions } from './users.ts';

/** Kökten yönetim panelindeki "Telafi İstatistikleri" bölümünün okuduğu sayılar. Hiçbir uçta soru içeriği yoktur. */

const SPKI = Buffer.from('302a300506032b6570032100', 'hex');
const FRESH = 60_000;
/** Panel isteği kendi gizli anahtarıyla imzalar; burada yalnızca açık anahtar durur. */
export function assertPanel(path: string, body: string, at: string | undefined, signature: string | undefined, now = Date.now()) {
  const raw = Buffer.from(env.STATS_PUBLIC_KEY ?? '', 'base64url');
  if (raw.length !== 32) throw new ApiFail('not_found');
  const key = createPublicKey({ key: Buffer.concat([SPKI, raw]), format: 'der', type: 'spki' });
  const ok = at && signature && Math.abs(now - Number(at)) < FRESH && verify(null, Buffer.from(`${at}\n${path}\n${body}`), key, Buffer.from(signature, 'base64url'));
  if (!ok) throw new ApiFail('unauthorized');
}

const days = z.int().min(1).max(366);
export const zOverview = z.object({ days });
export const zUser = z.object({ id: z.uuid(), days });
export const zProblem = zUser;
export const zUsers = z.object({
  days,
  filter: z.enum(['all', 'plus', 'free', 'full', 'active', 'quiet']).default('all'),
  sort: z.enum(['seen', 'questions', 'ai', 'cost', 'used', 'saved', 'solved', 'joined']).default('seen'),
  q: z.string().max(200).default(''),
  page: z.int().min(1).default(1),
  size: z.int().min(1).max(20_000).default(25),
});

const TODAY = "(now() at time zone 'Europe/Istanbul')::date";
/** `$1` gün sayısıdır; dönem bugünü de içerir. */
const START = `(${TODAY} - ($1::int - 1))`;
const BEFORE = `(${START} - $1::int)`;
const at = (day: string) => `(${day}::timestamp at time zone 'Europe/Istanbul')`;
const dayOf = (column: string) => `(${column} at time zone 'Europe/Istanbul')::date`;
/** Bu günden önce uygulamayı açmak yazılmıyordu; o günlerde yalnızca bir iş yapanlar aktif sayılır. */
const MEASURED = `(select ${dayOf('at')} from migrations where name = '008_kullanim_saati.sql')`;
/** "Bilemedim" denen soru çözülmüş sayılmaz. */
const SOLVED = 'answer is not null';
/** Öğrencinin onaylayıp defterine aldığı ve silmediği soru. */
const SAVED = "status = 'active' and confirmed_at is not null";
/** Hatanın sayılmayan, sabit alanları. */
const PROBLEM = 'e.id, e.source, e.kind, e.place, e.message';
const PEOPLE = 'join users u on u.id = x.user_id and not u.is_reviewer';

export type Plan = 'plus' | 'free' | 'test';
type Person = {
  id: string; email: string; exam: Exam | null; track: string | null; joined: Date; seen: Date | null; consent: boolean;
  plan: Plan; product: 'monthly' | 'yearly' | null; until: Date | null; renewing: boolean; used: number; limit: number;
  /** Yapay zekânın okuduğu ve haktan düşen soru. */ questions: number; questionsTotal: number; saved: number; savedTotal: number;
  answers: number; correct: number; answersTotal: number; aiCalls: number; aiCost: number; aiCostTotal: number; activeDays: number; hour: number | null;
};

/** Bütün kullanıcılar tek sorguda; süzme ve sıralama bellekte yapılır. On binlerce kullanıcıya kadar yeter. */
async function people(n: number, id: string | null = null): Promise<Person[]> {
  const list = await rows(pool, `
    select u.id, u.email, u.exam, u.track, u.created_at as joined, ac.user_id is not null as consent,
      s.product_id, s.environment, s.expires_at as until, coalesce(s.auto_renew, false) as renewing, s.started,
      coalesce(q.used, 0) as used, coalesce(q.period, 0) as questions, coalesce(q.total, 0) as "questionsTotal",
      coalesce(n.period, 0) as saved, coalesce(n.total, 0) as "savedTotal", coalesce(a.period, 0) as answers, coalesce(a.correct, 0) as correct, coalesce(a.total, 0) as "answersTotal",
      coalesce(i.calls, 0) as "aiCalls", coalesce(i.cost, 0) as "aiCost", coalesce(i.total, 0) as "aiCostTotal", coalesce(h.days, 0) as "activeDays", h.hour, h.seen
    from users u
    left join ai_consents ac on ac.user_id = u.id and ac.revoked_at is null
    left join lateral (select product_id, environment, expires_at, auto_renew, expires_at - case when product_id = $3 then interval '1 year' else interval '1 month' end as started
      from subscriptions where user_id = u.id and revoked_at is null and expires_at > now() order by environment = 'Production' desc, expires_at desc limit 1) s on true
    left join (select user_id, count(*) filter (where at >= ${MONTH_START})::int as used, count(*) filter (where at >= ${at(START)})::int as period, count(*)::int as total
      from usage_events where kind = 'question' group by 1) q on q.user_id = u.id
    left join (select user_id, count(*) filter (where confirmed_at >= ${at(START)})::int as period, count(*)::int as total from questions where ${SAVED} group by 1) n on n.user_id = u.id
    left join (select user_id, count(*) filter (where at >= ${at(START)})::int as period, count(*) filter (where at >= ${at(START)} and correct)::int as correct, count(*)::int as total
      from attempts where ${SOLVED} group by 1) a on a.user_id = u.id
    left join (select user_id, count(*) filter (where at >= ${at(START)})::int as calls, sum(cost_usd) filter (where at >= ${at(START)})::float8 as cost, sum(cost_usd)::float8 as total
      from ai_calls group by 1) i on i.user_id = u.id
    left join (select user_id, max(last_at) as seen, count(distinct day) filter (where day >= ${START})::int as days,
      mode() within group (order by hour) filter (where day >= ${START}) as hour from activity_hours group by 1) h on h.user_id = u.id
    where not u.is_reviewer and ($2::uuid is null or u.id = $2)`, [n, id, PRODUCTS.yearly]);
  return list.map(({ product_id, environment, started, ...r }) => ({
    ...r, plan: !product_id ? 'free' : environment === 'Production' ? 'plus' : 'test',
    product: !product_id ? null : product_id === PRODUCTS.yearly ? 'yearly' : 'monthly',
    limit: product_id ? plusQuestions(started) : LIMITS.free.questionsPerMonth,
  }) as Person);
}

const full = (p: Person) => p.used >= p.limit;
const count = <T>(list: T[], fn: (x: T) => unknown) => list.filter(fn).length;

export async function overview(n: number) {
  const [all, users, active, questions, saved, answers, pdfs, daily, hours, ai, aiSums, sales, month, dates, errors] = await Promise.all([
    people(n),
    one(pool, `select count(*) filter (where created_at >= ${at(START)})::int as added, count(*) filter (where created_at >= ${at(BEFORE)} and created_at < ${at(START)})::int as "addedBefore"
      from users where not is_reviewer`, [n]),
    one(pool, `select count(distinct user_id) filter (where day = ${TODAY})::int as today, count(distinct user_id) filter (where day > ${TODAY} - 7)::int as week,
        count(distinct user_id) filter (where day > ${TODAY} - 30)::int as month, count(distinct user_id) filter (where day >= ${START})::int as period,
        count(distinct user_id) filter (where day >= ${BEFORE} and day < ${START})::int as before
      from activity_hours x ${PEOPLE}`, [n]),
    one(pool, `select count(*) filter (where at >= ${at(START)})::int as period, count(*) filter (where at >= ${at(BEFORE)} and at < ${at(START)})::int as before, count(*)::int as total
      from usage_events x ${PEOPLE} where kind = 'question'`, [n]),
    one(pool, `select count(*) filter (where confirmed_at >= ${at(START)})::int as period, count(*) filter (where confirmed_at >= ${at(BEFORE)} and confirmed_at < ${at(START)})::int as before, count(*)::int as total
      from questions x ${PEOPLE} where ${SAVED}`, [n]),
    one(pool, `select count(*) filter (where ${SOLVED} and at >= ${at(START)})::int as period, count(*) filter (where at >= ${at(START)} and correct)::int as correct,
        count(*) filter (where ${SOLVED} and at >= ${at(BEFORE)} and at < ${at(START)})::int as before, count(*) filter (where ${SOLVED})::int as total,
        count(*) filter (where not (${SOLVED}) and at >= ${at(START)})::int as unknown, count(distinct user_id) filter (where ${SOLVED} and at >= ${at(START)})::int as people
      from attempts x ${PEOPLE}`, [n]),
    one(pool, `select count(*)::int as period from usage_events x ${PEOPLE} where kind = 'pdf' and at >= ${at(START)}`, [n]),
    rows(pool, `select d.day::date as day, coalesce(h.active, 0) as active, coalesce(j.n, 0) as added, coalesce(q.n, 0) as questions, coalesce(k.n, 0) as saved,
        coalesce(t.n, 0) as answers, coalesce(c.n, 0) as "aiCalls", coalesce(c.cost, 0) as "aiCost", coalesce(s.paid, 0) as paid
      from generate_series(${START}::timestamp, ${TODAY}::timestamp, interval '1 day') d(day)
      left join (select day, count(distinct user_id)::int as active from activity_hours x ${PEOPLE} where day >= ${START} group by 1) h on h.day = d.day::date
      left join (select ${dayOf('created_at')} as day, count(*)::int as n from users where not is_reviewer and created_at >= ${at(START)} group by 1) j on j.day = d.day::date
      left join (select ${dayOf('at')} as day, count(*)::int as n from usage_events x ${PEOPLE} where kind = 'question' and at >= ${at(START)} group by 1) q on q.day = d.day::date
      left join (select ${dayOf('confirmed_at')} as day, count(*)::int as n from questions x ${PEOPLE} where ${SAVED} and confirmed_at >= ${at(START)} group by 1) k on k.day = d.day::date
      left join (select ${dayOf('at')} as day, count(*)::int as n from attempts x ${PEOPLE} where ${SOLVED} and at >= ${at(START)} group by 1) t on t.day = d.day::date
      left join (select ${dayOf('at')} as day, count(*)::int as n, sum(cost_usd)::float8 as cost from ai_calls x left join users u on u.id = x.user_id
        where at >= ${at(START)} and u.is_reviewer is not true group by 1) c on c.day = d.day::date
      left join (select day, sum(paid)::float8 / 1000 as paid from store_days where day >= ${START} group by 1) s on s.day = d.day::date
      order by 1`, [n]),
    rows(pool, `select extract(isodow from day)::int as dow, hour, count(*)::int as n from activity_hours x ${PEOPLE} where day >= ${START} group by 1, 2 order by 1, 2`, [n]),
    rows(pool, `select kind, count(*)::int as calls, count(*) filter (where ok)::int as ok, sum(cost_usd)::float8 as cost from ai_calls x left join users u on u.id = x.user_id
      where at >= ${at(START)} and u.is_reviewer is not true group by 1 order by cost desc`, [n]),
    one(pool, `select coalesce(sum(cost_usd) filter (where at >= ${at(BEFORE)} and at < ${at(START)}), 0)::float8 as before, coalesce(sum(cost_usd) filter (where at >= ${MONTH_START}), 0)::float8 as month
      from ai_calls x left join users u on u.id = x.user_id where u.is_reviewer is not true and $1::int > 0`, [n]),
    rows<{ event: SaleEvent; n: number; paid: number }>(pool, `select event, sum(n)::int as n, sum(paid)::float8 / 1000 as paid from store_days where day >= ${START} group by 1`, [n]),
    one(pool, `select coalesce(sum(paid), 0)::float8 / 1000 as paid from store_days where day >= date_trunc('month', ${TODAY})::date`),
    one(pool, `select ${TODAY} as "to", ${START} as "from", ${MEASURED} as measured`, [n]),
    one(pool, `select coalesce(sum(n), 0)::int as period, count(distinct user_id)::int as people from error_hits where day >= ${START}`, [n]),
  ]);
  const plus = all.filter((p) => p.plan === 'plus');
  const exams = [...Map.groupBy(all, (p) => p.exam)].map(([exam, list]) => ({ exam, n: list.length })).sort((x, y) => y.n - x.n || Number(x.exam === null) - Number(y.exam === null));
  const costOf = (list: Person[]) => list.reduce((sum, p) => sum + p.aiCost, 0);
  return {
    now: new Date(), from: dates!.from, to: dates!.to, measuredFrom: dates!.measured,
    users: {
      total: all.length, ...users, plus: plus.length, monthly: count(plus, (p) => p.product === 'monthly'), yearly: count(plus, (p) => p.product === 'yearly'),
      renewing: count(plus, (p) => p.renewing), testPlus: count(all, (p) => p.plan === 'test'),
    },
    active, questions, saved, answers, pdfs, daily, hours, exams, errors,
    quota: { full: count(all, full), near: count(all, (p) => !full(p) && p.used >= p.limit * 0.8) },
    funnel: {
      joined: all.length, exam: count(all, (p) => p.exam), consent: count(all, (p) => p.consent), question: count(all, (p) => p.questionsTotal),
      answer: count(all, (p) => p.answersTotal), plus: plus.length,
    },
    ai: { kinds: ai, ...aiSums, plus: costOf(plus), free: costOf(all.filter((p) => p.plan === 'free')) },
    sales: { events: Object.fromEntries(sales.map((s) => [s.event, s.n])), paid: sales.reduce((sum, s) => sum + s.paid, 0), monthPaid: month!.paid, net: APPLE_NET },
  };
}

const DAY = 86_400_000;
const FILTERS: Record<z.infer<typeof zUsers>['filter'], (p: Person) => unknown> = {
  all: () => true, plus: (p) => p.plan === 'plus', free: (p) => p.plan === 'free', full,
  active: (p) => p.seen && p.seen.getTime() > Date.now() - 7 * DAY,
  quiet: (p) => (p.seen ?? p.joined).getTime() < Date.now() - 14 * DAY,
};
const SORTS: Record<z.infer<typeof zUsers>['sort'], (p: Person) => number> = {
  seen: (p) => p.seen?.getTime() ?? 0, questions: (p) => p.questions, ai: (p) => p.aiCalls, cost: (p) => p.aiCost, used: (p) => p.used / p.limit, saved: (p) => p.saved, solved: (p) => p.answers, joined: (p) => p.joined.getTime(),
};
/** Listede adresin başı yeter; tamamı yalnızca kişinin sayfasında görünür. */
const mask = (email: string) => {
  const [name, domain] = email.split('@') as [string, string];
  return `${name.slice(0, name.length > 3 ? 3 : 1)}•••@${domain}`;
};

export async function userList({ days: n, filter, sort, q, page, size }: z.infer<typeof zUsers>) {
  const all = await people(n), find = q.trim().toLowerCase();
  const list = all.filter((p) => FILTERS[filter](p) && (!find || p.email.includes(find)))
    .sort((x, y) => SORTS[sort](y) - SORTS[sort](x) || y.joined.getTime() - x.joined.getTime());
  return {
    total: list.length, page,
    counts: Object.fromEntries(Object.entries(FILTERS).map(([k, fn]) => [k, count(all, fn)])),
    rows: list.slice((page - 1) * size, page * size).map((p) => ({ ...p, email: mask(p.email) })),
  };
}

export async function userDetail(id: string, n: number) {
  const [p] = await people(n, id);
  if (!p) throw new ApiFail('not_found');
  const [daily, hours, notebook, kinds, extra, errors] = await Promise.all([
    rows(pool, `select d.day::date as day, h.day is not null as active, coalesce(q.n, 0) as questions, coalesce(k.n, 0) as saved, coalesce(t.n, 0) as answers, coalesce(c.n, 0) as "aiCalls"
      from generate_series(${START}::timestamp, ${TODAY}::timestamp, interval '1 day') d(day)
      left join (select distinct day from activity_hours where user_id = $2) h on h.day = d.day::date
      left join (select ${dayOf('at')} as day, count(*)::int as n from usage_events where user_id = $2 and kind = 'question' group by 1) q on q.day = d.day::date
      left join (select ${dayOf('confirmed_at')} as day, count(*)::int as n from questions where user_id = $2 and ${SAVED} group by 1) k on k.day = d.day::date
      left join (select ${dayOf('at')} as day, count(*)::int as n from attempts where user_id = $2 and ${SOLVED} group by 1) t on t.day = d.day::date
      left join (select ${dayOf('at')} as day, count(*)::int as n from ai_calls where user_id = $2 group by 1) c on c.day = d.day::date
      order by 1`, [n, id]),
    rows<{ hour: number; n: number }>(pool, `select h.hour, count(a.day)::int as n from generate_series(0, 23) h(hour)
      left join activity_hours a on a.hour = h.hour and a.user_id = $2 and a.day >= ${START} group by 1 order by 1`, [n, id]),
    one(pool, `select (select count(*)::int from questions where user_id = $1 and ${SAVED} and filled) as filled,
      (select count(*)::int from attempts where user_id = $1 and not (${SOLVED})) as unknown, (select count(*)::int from attempts where user_id = $1 and correct) as correct`, [id]),
    rows(pool, `select kind, count(*)::int as calls, count(*) filter (where ok)::int as ok, sum(cost_usd)::float8 as cost from ai_calls where user_id = $2 and at >= ${at(START)} group by 1 order by cost desc`, [n, id]),
    one(pool, `select (select count(*)::int from usage_events where user_id = $1 and kind = 'pdf' and at >= ${MONTH_START}) as pdfs,
      (date_trunc('month', now() at time zone 'Europe/Istanbul') + interval '1 month')::date as resets, ${MEASURED} as measured`, [id]),
    rows(pool, `select ${PROBLEM}, sum(h.n)::int as n, max(h.last_at) as "lastAt" from error_hits h join errors e on e.id = h.error_id
      where h.user_id = $2 and h.day >= ${START} group by e.id order by max(h.last_at) desc limit 20`, [n, id]),
  ]);
  return {
    ...p, aiConsent: p.consent, pdfs: extra!.pdfs, pdfLimit: LIMITS[p.plan === 'free' ? 'free' : 'plus'].pdfPerMonth, resetsOn: extra!.resets, measuredFrom: extra!.measured,
    daily, hours: hours.map((h) => h.n), notebook, ai: kinds, errors,
  };
}

const newestFirst = (list: string[]) => list.filter(Boolean).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
/** İnceleme hesabının yaşadığı hata da görünür: uygulamadaki sorun herkes için aynıdır. */
export async function problemList(n: number) {
  const [list, total, daily, versions, photos] = await Promise.all([
    rows(pool, `select ${PROBLEM}, e.first_at as "firstAt", max(h.last_at) as "lastAt", sum(h.n)::int as n, count(distinct h.user_id)::int as people, array_agg(distinct h.version) as versions
      from error_hits h join errors e on e.id = h.error_id where h.day >= ${START} group by e.id order by people desc, n desc, max(h.last_at) desc limit 200`, [n]),
    one(pool, `select coalesce(sum(n) filter (where day >= ${START}), 0)::int as n, coalesce(sum(n) filter (where day >= ${START} and source = 'app'), 0)::int as app,
        coalesce(sum(n) filter (where day >= ${START} and source = 'server'), 0)::int as server, count(distinct user_id) filter (where day >= ${START})::int as people,
        coalesce(sum(n) filter (where day < ${START}), 0)::int as before
      from error_hits h join errors e on e.id = h.error_id where day >= ${BEFORE}`, [n]),
    rows(pool, `select d.day::date as day, coalesce(sum(h.n) filter (where e.source = 'app'), 0)::int as app, coalesce(sum(h.n) filter (where e.source = 'server'), 0)::int as server
      from generate_series(${START}::timestamp, ${TODAY}::timestamp, interval '1 day') d(day) left join error_hits h on h.day = d.day::date left join errors e on e.id = h.error_id group by 1 order by 1`, [n]),
    rows(pool, `select version, sum(n)::int as n, count(distinct user_id)::int as people from error_hits where day >= ${START} and version <> '' group by 1`, [n]),
    // Fotoğrafın son durumu sayılır: yeniden çekilip okunan soru okunmuştur.
    one(pool, `select count(*) filter (where status in ('review', 'active') or (status = 'failed' and failure <> 'temporary'))::int as reads,
        ${['unreadable', 'not_question', 'multiple', 'temporary'].map((f) => `count(*) filter (where status = 'failed' and failure = '${f}')::int as ${f}`).join(', ')}
      from questions x ${PEOPLE} where photo_key is not null and x.created_at >= ${at(START)}`, [n]),
  ]);
  const order = newestFirst(versions.map((v) => v.version));
  return {
    now: new Date(), total, daily, photos, versions: order.map((v) => versions.find((x) => x.version === v)!),
    rows: list.map((r) => ({ ...r, versions: newestFirst(r.versions) })),
  };
}

export async function problemDetail(id: string, n: number) {
  const problem = await one(pool, `select ${PROBLEM}, e.stack, e.first_at as "firstAt", e.last_at as "lastAt" from errors e where e.id = $1`, [id]);
  if (!problem) throw new ApiFail('not_found');
  const [daily, versions, who, sums] = await Promise.all([
    rows(pool, `select d.day::date as day, coalesce(sum(h.n), 0)::int as n from generate_series(${START}::timestamp, ${TODAY}::timestamp, interval '1 day') d(day)
      left join error_hits h on h.day = d.day::date and h.error_id = $2 group by 1 order by 1`, [n, id]),
    rows(pool, `select version, os, sum(n)::int as n, count(distinct user_id)::int as people from error_hits where error_id = $2 and day >= ${START} group by 1, 2 order by n desc limit 20`, [n, id]),
    rows(pool, `select u.id, u.email, u.is_reviewer as reviewer, sum(h.n)::int as n, max(h.last_at) as "lastAt" from error_hits h join users u on u.id = h.user_id
      where h.error_id = $2 and h.day >= ${START} group by u.id order by n desc limit 50`, [n, id]),
    one(pool, `select coalesce(sum(n), 0)::int as n, count(distinct user_id)::int as affected from error_hits where error_id = $2 and day >= ${START}`, [n, id]),
  ]);
  return { ...problem, ...sums, daily, versions, people: who.map((p) => ({ ...p, email: mask(p.email) })) };
}
