import { addDays, INSIGHT_MIN_QUESTIONS, type InsightCharts, type Question, type Reason } from '@telafi/shared';
import { type Key, t } from '@/i18n';
import { inThem, ofThem } from './turkish';
import { daysBetween } from './dates';
import { subjectSummaries, topicSummaries } from './notebook';

/** Bundan az veriyle oran ya da çizgi çizilmez. */
export const MIN_OPEN = INSIGHT_MIN_QUESTIONS, MIN_TOPIC = 3, MIN_POINT = 5;
type Week = InsightCharts['weeks'][number];

// Gidişat

/** Grafiğin tepesi en yüksek sütundur; on sorudan az haftada tek soru bütün boyu doldurmaz. */
export const barHeight = (n: number, most: number, height: number) => Math.round((n / Math.max(10, most)) * height);
export const weekName = (i: number, count: number) => t((['insight.this', 'insight.previous'] as const)[count - 1 - i] ?? 'insight.ago', { n: count - 1 - i });

export function weekHead(weeks: Week[]): { key: Key; n: number } {
  const now = weeks.at(-1)!, before = weeks.at(-2)!;
  const best = Math.max(...weeks.slice(0, -1).map((w) => w.filled));
  if (now.filled) return { key: best && now.filled > best ? 'insight.head.best' : 'insight.head.filled', n: now.filled };
  if (before.filled) return { key: 'insight.head.last', n: before.filled };
  return now.added ? { key: 'insight.head.added', n: now.added } : { key: 'insight.head.none', n: 0 };
}

const sum = (list: number[]) => list.reduce((a, n) => a + n, 0);
/** VoiceOver sütunları tek tek gezmeden önce bunu okur. */
export function weeksSummary(weeks: Week[]) {
  const top = Math.max(...weeks.map((w) => w.filled));
  const all = t('insight.weeks.summary', { added: sum(weeks.map((w) => w.added)), filled: sum(weeks.map((w) => w.filled)) });
  return top ? `${all} ${t('insight.weeks.top', { week: weekName(weeks.findLastIndex((w) => w.filled === top), weeks.length), n: top })}` : all;
}

export type Level = 0 | 1 | 2 | 3;
/** Dört takvim haftası, pazartesiden. `level` null: gün henüz gelmedi. */
export function calendar(days: InsightCharts['days'], today: string) {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const first = addDays(today, -21 - weekday);
  const count = new Map(days.map((d) => [d.day, d.n]));
  const cells = Array.from({ length: 28 }, (_, i) => { const day = addDays(first, i); return { day, n: count.get(day) ?? 0 }; });
  // Az çalışılan ayda tek soruluk gün "çok" görünmesin diye ölçek en az altıya göre bölünür.
  const top = Math.max(6, ...cells.map((c) => c.n));
  const level = (n: number) => (n ? Math.min(3, Math.ceil((n / top) * 3)) : 0) as Level;
  // Bu hafta gelmiş günler bir kez fazla sayılır; o yüzden toplam değil ortalama karşılaştırılır.
  const byWeekday = Array.from({ length: 7 }, (_, k) => { const same = cells.filter((c, i) => i % 7 === k && c.day <= today); return sum(same.map((c) => c.n)) / same.length; });
  const most = Math.max(...byWeekday);
  return {
    cells: cells.map((c) => ({ ...c, level: c.day > today ? null : level(c.n) })),
    active: cells.filter((c) => c.n > 0).length,
    passed: daysBetween(first, today) + 1,
    busiest: most && byWeekday.filter((n) => n === most).length === 1 ? byWeekday.indexOf(most) : null,
  };
}
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;
export function calendarSummary({ active, passed, busiest }: ReturnType<typeof calendar>) {
  const all = active === passed ? t('insight.days.all', { total: passed }) : t('insight.days.summary', { total: passed, part: inThem(active) });
  return busiest === null ? all : `${all} ${t('insight.days.busiest', { day: t(`weekday.${busiest as (typeof WEEKDAYS)[number]}`) })}`;
}

// Nedenler

export const columns = ['islem', 'dikkat', 'bilgi', 'sure'] as const satisfies readonly Reason[];
export type Cell = { n: number; /** O hücrede en çok sorusu olan konu. */ topic: string | null };
export type Row = { id: string; label: string; total: number; cells: Record<Reason, Cell> };

export function matrixOf(questions: Question[]) {
  const rows = subjectSummaries(questions).filter((s) => s.open).sort((a, b) => b.open - a.open).map((s): Row => {
    const cell = (reason: Reason): Cell => {
      const counts = s.topics.map((k) => ({ name: k.path.topic.name, n: k.questions.filter((q) => !q.filled && q.reason === reason).length }));
      const most = counts.reduce<(typeof counts)[number] | null>((a, b) => (b.n > (a?.n ?? 0) ? b : a), null);
      return { n: sum(counts.map((c) => c.n)), topic: most?.name ?? null };
    };
    return { id: s.id, label: s.label, total: s.open, cells: { islem: cell('islem'), dikkat: cell('dikkat'), bilgi: cell('bilgi'), sure: cell('sure') } };
  });
  const all = rows.flatMap((row) => columns.map((reason) => ({ subject: row.id, label: row.label, reason, ...row.cells[reason] })));
  const biggest = (list: typeof all) => list.reduce<(typeof all)[number] | null>((a, b) => (b.n > (a?.n ?? 0) ? b : a), null);
  const totals = columns.map((reason) => ({ reason, n: sum(rows.map((r) => r.cells[reason].n)) }));
  const most = totals.reduce((a, b) => (b.n > a.n ? b : a));
  const where = biggest(all.filter((c) => c.reason === most.reason));
  const total = sum(rows.map((r) => r.total));
  return {
    rows, total, top: biggest(all), max: biggest(all)?.n ?? 0,
    head: where && { reason: most.reason, n: most.n, subject: where.label, inSubject: where.n },
    missing: Math.max(0, MIN_OPEN - total),
  };
}
/** Alan soru sayısıyla orantılı; boş hücrede küçük gri nokta. */
export const circleSize = (n: number, max: number) => (n ? Math.max(12, Math.round(50 * Math.sqrt(n / max))) : 8);
export const cellLabel = (row: Row, reason: Reason) => t('insight.cell', { subject: row.label, reason: t(`insight.reason.${reason}`), n: row.cells[reason].n });
export const matrixHead = (m: ReturnType<typeof matrixOf>) =>
  m.head && t(m.rows.length === 1 ? 'insight.head.reason.one' : 'insight.head.reason', { total: m.total, part: ofThem(m.head.n), reason: t(`insight.reason.${m.head.reason}`), inPart: ofThem(m.head.inSubject), subject: m.head.subject });
export const matrixSummary = (m: ReturnType<typeof matrixOf>) =>
  [t('insight.matrix.summary', { n: m.rows.length, total: m.total }), m.top && t('insight.matrix.top', { subject: m.top.label, reason: t(`insight.reason.${m.top.reason}`), n: m.top.n })].filter(Boolean).join(' ');

// Konular

export function topicRates(questions: Question[]) {
  const all = topicSummaries(questions).map((k) => ({ id: k.path.topic.id, name: k.path.topic.name, total: k.open + k.filled, filled: k.filled, rate: Math.round((k.filled / (k.open + k.filled)) * 100) }));
  const rows = all.filter((k) => k.total >= MIN_TOPIC).sort((a, b) => a.rate - b.rate || b.total - a.total || a.name.localeCompare(b.name, 'tr'));
  const closest = rows.length ? null : all.reduce<(typeof all)[number] | null>((a, b) => (b.total > (a?.total ?? 0) ? b : a), null);
  return {
    rows, few: all.length - rows.length, total: sum(all.map((k) => k.total)),
    head: { good: rows.findLast((k) => k.rate >= 50)?.name ?? null, none: rows.find((k) => !k.filled)?.name ?? null },
    next: closest && { name: closest.name, missing: MIN_TOPIC - closest.total },
  };
}
export function topicsHead({ head, rows }: ReturnType<typeof topicRates>) {
  const said = [head.good && t('insight.head.good', { topic: head.good }), head.none && t('insight.head.zero', { topic: head.none })].filter(Boolean);
  return said.length ? said.join(' ') : rows[0] ? t('insight.head.lowest', { topic: rows[0].name, rate: rows[0].rate }) : null;
}

export function memoryLine(memory: NonNullable<InsightCharts['memory']>) {
  const points = memory.map((m) => ({ days: m.days, rate: m.asked >= MIN_POINT ? Math.round((m.right / m.asked) * 100) : null }));
  const known = points.flatMap((p) => (p.rate === null ? [] : [{ days: p.days, rate: p.rate }]));
  const [a = 0, b = 0] = memory.map((m) => m.asked).sort((x, y) => y - x);
  return { points, known, last: known.at(-1) ?? null, missing: Math.max(0, MIN_POINT - a) + Math.max(0, MIN_POINT - b) };
}
export const memorySummary = ({ known }: ReturnType<typeof memoryLine>) =>
  `${t('insight.memory.summary')} ${known.map((p) => t('insight.memory.point', { days: p.days, rate: p.rate })).join(', ')}.`;
