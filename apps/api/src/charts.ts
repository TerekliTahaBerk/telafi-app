import { addDays, INTERVALS, type InsightCharts } from '@telafi/shared';

const WEEKS = 8, DAYS = 28;
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/**
 * İçgörü çizimlerinin sayıları. Günler kullanıcının yerel günüdür, cevaplar eskiden yeniye sıralı gelir.
 * Telafi: haftaya açık giren ve haftanın son cevabı doğru olan soru.
 */
export function chartsOf(questions: { id: string; day: string }[], answers: { id: string; day: string; correct: boolean }[], today: string, monday: string) {
  const first = addDays(monday, -7 * (WEEKS - 1)), since = addDays(today, 1 - DAYS);
  const weeks = Array.from({ length: WEEKS }, (_, i) => ({ start: addDays(first, 7 * i), added: 0, filled: 0 }));
  const days = new Map<string, number>();
  const memory = INTERVALS.map((n) => ({ days: n as number, asked: 0, right: 0 }));
  const work = (day: string) => { if (day >= since && day <= today) days.set(day, (days.get(day) ?? 0) + 1); };

  const seen = new Map<string, { last: string; filled: boolean; week: number; before: boolean }>();
  for (const q of questions) {
    const w = weeks[Math.floor(between(first, q.day) / 7)];
    if (w) w.added++;
    work(q.day);
    seen.set(q.id, { last: q.day, filled: false, week: -1, before: false });
  }
  for (const a of answers) {
    const q = seen.get(a.id);
    if (!q) continue;
    work(a.day);
    const gap = between(q.last, a.day);
    const bin = memory.findLast((m) => m.days <= gap);
    if (bin) { bin.asked++; if (a.correct) bin.right++; }
    const week = Math.floor(between(first, a.day) / 7);
    if (week !== q.week) { q.week = week; q.before = q.filled; }
    // Hafta içinde açılıp yeniden dolan soru bir kez, dolup açılan hiç sayılmasın diye fark eklenip çıkarılır.
    if (weeks[week] && !q.before && a.correct !== q.filled) weeks[week].filled += a.correct ? 1 : -1;
    q.filled = a.correct;
    q.last = a.day;
  }
  return { weeks, days: [...days].map(([day, n]) => ({ day, n })).sort((a, b) => a.day.localeCompare(b.day)), memory } satisfies InsightCharts;
}
