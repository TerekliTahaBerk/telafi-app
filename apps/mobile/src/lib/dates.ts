import type { Locale } from '@telafi/shared';
import { onDate } from './turkish';

/** Telefonun kendi günü (YYYY-AA-GG). Sunucuya saat dilimi ayrıca bildirildiği için ikisi aynı günü gösterir. */
export function deviceDay(at: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
export const daysBetween = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);

/** Arapçada da soru numaralarıyla aynı rakamlar kullanılır. */
const tag = (locale: Locale) => (locale === 'ar' ? 'ar-u-nu-latn' : locale);

export const dayAndMonth = (day: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag(locale), { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(utc(day));

export const fullDate = (day: string, locale: Locale) =>
  new Intl.DateTimeFormat(tag(locale), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(day));

/** Rusçada gün adı "в" ile birlikte çekimlenir; Intl yalın halini verir. */
const RU_WEEKDAYS = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
const weekday = (day: string, locale: Locale) =>
  locale === 'ru' ? RU_WEEKDAYS[utc(day).getUTCDay()]! : new Intl.DateTimeFormat(tag(locale), { weekday: 'long', timeZone: 'UTC' }).format(utc(day));

export type When = { key: 'when.now' | 'when.tomorrow' | 'when.weekday' | 'when.date'; day: string };
/** "Perşembe günü", "29 Aralık’ta" gibi bir zaman ifadesinin parçaları. */
export function whenDue(dueOn: string, today: string, locale: Locale): When {
  const n = daysBetween(today, dueOn);
  if (n <= 0) return { key: 'when.now', day: '' };
  if (n === 1) return { key: 'when.tomorrow', day: '' };
  if (n < 7) return { key: 'when.weekday', day: weekday(dueOn, locale) };
  return { key: 'when.date', day: dateOn(dueOn, locale) };
}
export const dateOn = (day: string, locale: Locale) => (locale === 'tr' ? onDate(day) : dayAndMonth(day, locale));

export type Ago = { key: 'ago.today' | 'ago.yesterday' | 'ago.days' | 'ago.week' | 'ago.date'; n: number; day: string };
export function addedAgo(createdAt: string, today: string, locale: Locale): Ago {
  const day = deviceDay(new Date(createdAt));
  const n = Math.max(0, daysBetween(day, today));
  if (n === 0) return { key: 'ago.today', n, day: '' };
  if (n === 1) return { key: 'ago.yesterday', n, day: '' };
  if (n < 7) return { key: 'ago.days', n, day: '' };
  if (n < 14) return { key: 'ago.week', n, day: '' };
  return { key: 'ago.date', n, day: dayAndMonth(day, locale) };
}

/** Tasarımdaki gibi Türkçede "19.00", diğer dillerde "19:00". */
export const clock = (hour: number, minute: number, locale: Locale) =>
  `${String(hour).padStart(2, '0')}${locale === 'tr' ? '.' : ':'}${String(minute).padStart(2, '0')}`;

/**
 * Mağazanın verdiği yıllık tutardan aylık karşılık. Mağaza fiyatı telefonun diline göre değil ülkesine göre yazar;
 * iki tutar yan yana durduğu için simge ve ayraç mağazanın yazdığından alınır.
 */
export function perMonth(yearly: number, displayPrice: string, currency: string, locale: Locale): string {
  const month = yearly / 12;
  const digits = month < 10 ? 2 : 0;
  const amount = displayPrice.match(/\d[\d.,\s]*\d|\d/)?.[0];
  if (!amount) return new Intl.NumberFormat(tag(locale), { style: 'currency', currency, maximumFractionDigits: digits }).format(month);
  const point = amount.match(/([.,])\d{2}$/)?.[1] ?? '.';
  return displayPrice.replace(amount, month.toFixed(digits).replace('.', point));
}
