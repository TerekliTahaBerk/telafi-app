import { onDate } from './turkish';

/** Telefonun kendi günü (YYYY-AA-GG). Sunucuya saat dilimi ayrıca bildirildiği için ikisi aynı günü gösterir. */
export function deviceDay(at: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
export const daysBetween = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);

export const dayAndMonth = (day: string) =>
  new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(utc(day));

export const fullDate = (day: string) =>
  new Intl.DateTimeFormat('tr', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(day));

const weekday = (day: string) => new Intl.DateTimeFormat('tr', { weekday: 'long', timeZone: 'UTC' }).format(utc(day));

export type When = { key: 'when.now' | 'when.tomorrow' | 'when.weekday' | 'when.date'; day: string };
/** "Perşembe günü", "29 Aralık’ta" gibi bir zaman ifadesinin parçaları. */
export function whenDue(dueOn: string, today: string): When {
  const n = daysBetween(today, dueOn);
  if (n <= 0) return { key: 'when.now', day: '' };
  if (n === 1) return { key: 'when.tomorrow', day: '' };
  if (n < 7) return { key: 'when.weekday', day: weekday(dueOn) };
  return { key: 'when.date', day: onDate(dueOn) };
}
export type Ago = { key: 'ago.today' | 'ago.yesterday' | 'ago.days' | 'ago.week' | 'ago.date'; n: number; day: string };
export function addedAgo(createdAt: string, today: string): Ago {
  const day = deviceDay(new Date(createdAt));
  const n = Math.max(0, daysBetween(day, today));
  if (n === 0) return { key: 'ago.today', n, day: '' };
  if (n === 1) return { key: 'ago.yesterday', n, day: '' };
  if (n < 7) return { key: 'ago.days', n, day: '' };
  if (n < 14) return { key: 'ago.week', n, day: '' };
  return { key: 'ago.date', n, day: dayAndMonth(day) };
}

/** "19.00" */
export const clock = (hour: number, minute: number) => `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')}`;

/**
 * Mağazanın verdiği yıllık tutardan aylık karşılık. Mağaza fiyatı telefonun diline göre değil ülkesine göre yazar;
 * iki tutar yan yana durduğu için simge ve ayraç mağazanın yazdığından alınır.
 */
export function perMonth(yearly: number, displayPrice: string, currency: string): string {
  const month = yearly / 12;
  const digits = month < 10 ? 2 : 0;
  const amount = displayPrice.match(/\d[\d.,\s]*\d|\d/)?.[0];
  if (!amount) return new Intl.NumberFormat('tr', { style: 'currency', currency, maximumFractionDigits: digits }).format(month);
  const point = amount.match(/([.,])\d{2}$/)?.[1] ?? '.';
  return displayPrice.replace(amount, month.toFixed(digits).replace('.', point));
}

export type Taken = { key: 'queue.taken.now' | 'queue.taken.minutes' | 'queue.taken.hours' | 'queue.taken.days'; n: number };
export function takenAgo(at: string, now: number): Taken {
  const minutes = Math.floor((now - new Date(at).getTime()) / 60_000);
  if (minutes < 1) return { key: 'queue.taken.now', n: 0 };
  if (minutes < 60) return { key: 'queue.taken.minutes', n: minutes };
  if (minutes < 60 * 24) return { key: 'queue.taken.hours', n: Math.floor(minutes / 60) };
  return { key: 'queue.taken.days', n: Math.floor(minutes / 60 / 24) };
}
