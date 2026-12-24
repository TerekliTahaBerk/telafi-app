import { addDays, type Question } from '@telafi/shared';
import { daysBetween, deviceDay } from './dates';
import { groupBy } from './group';

export type ReminderTime = { hour: number; minute: number };
export type Reminder = { at: Date; count: number; topics: { id: string; n: number }[] };

export type Permission = 'granted' | 'ask' | 'denied';
/** Hesap ekranında yazan durum. İzin yokken saat yazmak, bildirim gelecekmiş gibi gösterir. İzin daha okunmadıysa null. */
export const reminderStatus = (time: ReminderTime | 'off', permission: Permission | null): 'on' | 'off' | 'blocked' | null =>
  time === 'off' || permission === 'ask' ? 'off' : permission === 'granted' ? 'on' : permission && 'blocked';

/** iOS en çok 64 bekleyen bildirim tutar. */
const MAX = 40;
const DAYS = 60;
/** Uygulamayı uzun süre açmayan birine her gün aynı bildirimi göndermemek için. */
const DAILY_UNTIL = 14;

/** Yalnızca o gün zamanı gelmiş soru varsa bildirim kurulur. Her cevaptan ve açılıştan sonra baştan hesaplanır. */
export function planReminders(questions: Question[], time: ReminderTime, now: Date): Reminder[] {
  const due = questions.filter((q) => q.status === 'active' && q.dueOn);
  if (!due.length) return [];
  const today = deviceDay(now);
  const out: Reminder[] = [];
  for (let i = 0; i < DAYS && out.length < MAX; i++) {
    const day = addDays(today, i);
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, time.hour, time.minute);
    if (at <= now) continue;
    const list = due.filter((q) => daysBetween(q.dueOn!, day) >= 0);
    if (!list.length || (i >= DAILY_UNTIL && !due.some((q) => q.dueOn === day))) continue;
    const topics = [...groupBy(list, (q) => q.topicId)].flatMap(([id, l]) => (id ? [{ id, n: l.length }] : [])).sort((a, b) => b.n - a.n);
    out.push({ at, count: list.length, topics });
  }
  return out;
}
