import { addDays, type Question } from '@telafi/shared';
import { daysBetween, deviceDay } from './dates';

export type ReminderTime = { hour: number; minute: number };
export type Reminder = { at: Date; count: number };

/** iOS en çok 64 bekleyen bildirim tutar. */
const MAX = 40;
const DAYS = 60;
/** Uygulamayı uzun süre açmayan birine her gün aynı bildirimi göndermemek için. */
const DAILY_UNTIL = 14;

/** Yalnızca o gün zamanı gelmiş soru varsa bildirim kurulur. Her cevaptan ve açılıştan sonra baştan hesaplanır. */
export function planReminders(questions: Question[], time: ReminderTime, now: Date): Reminder[] {
  const due = questions.filter((q) => q.status === 'active' && q.dueOn).map((q) => q.dueOn!);
  if (!due.length) return [];
  const today = deviceDay(now);
  const out: Reminder[] = [];
  for (let i = 0; i < DAYS && out.length < MAX; i++) {
    const day = addDays(today, i);
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, time.hour, time.minute);
    if (at <= now) continue;
    const count = due.filter((d) => daysBetween(d, day) >= 0).length;
    if (count && (i < DAILY_UNTIL || due.includes(day))) out.push({ at, count });
  }
  return out;
}
