import type { Exam, Me, Question } from '@telafi/shared';
import { addedAgo, daysBetween, deviceDay, fullDate, whenDue } from '@/lib/dates';
import { atTime, ofThem, ofThemObject, onDate } from '@/lib/turkish';
import { type Key, t } from '.';

/** Sayı ve tarihe göre ek alan ifadeler. */
export const phrases = {
  /** "8’i" */
  part: ofThem,
  /** "14’ünü" */
  partObject: ofThemObject,
  when: (day: string) => { const w = whenDue(day, deviceDay()); return t(w.key, { day: w.day }); },
  /** "Yarın", "3 gün sonra". Satır başında kullanılınca ilk harfi büyütülür. */
  inDays: (n: number, first?: boolean) => {
    const s = n <= 0 ? t('when.now') : n === 1 ? t('when.tomorrow') : t('when.days', { n });
    return first ? s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) : s;
  },
  daysTo: (day: string) => daysBetween(deviceDay(), day),
  /** "19.30’da" */
  at: atTime,
  /** "1 Ocak’ta" */
  on: onDate,
  full: (iso: string) => fullDate(deviceDay(new Date(iso))),
  added: (q: Question) => {
    const a = addedAgo(q.createdAt, deviceDay());
    return t(a.key, { reason: q.reason ? t(`reason.${q.reason}`) : t('review.none'), n: a.n, day: a.day });
  },
  exam: (me: Pick<Me, 'exam' | 'track'>) => [me.exam, me.track && t(`track.${me.track}` as Key)].filter(Boolean).join(' '),
  examBody: (exam: Exam) => t(`exam.${exam}`),
};
