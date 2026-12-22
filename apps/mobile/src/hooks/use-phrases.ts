import type { Exam, Me, Question } from '@telafi/shared';
import { useMemo } from 'react';
import { type Key, useT } from '@/i18n';
import { inReadingDirection } from '@/lib/direction';
import { addedAgo, dateOn, deviceDay, fullDate, whenDue } from '@/lib/dates';
import { ofThem, ofThemObject } from '@/lib/turkish';

/** Sayı ve tarihe göre değişen ifadeler: Türkçede ek alır, diğer dillerde yalın kalır. */
export function usePhrases() {
  const { t, locale } = useT();
  return useMemo(() => {
    const today = deviceDay();
    return {
      /** "8’i" */
      part: (n: number) => (locale === 'tr' ? ofThem(n) : `${n}`),
      /** "14’ünü" */
      partObject: (n: number) => (locale === 'tr' ? ofThemObject(n) : `${n}`),
      when: (day: string) => { const w = whenDue(day, today, locale); return t(w.key, { day: w.day }); },
      on: (day: string) => dateOn(day, locale),
      full: (iso: string) => fullDate(deviceDay(new Date(iso)), locale),
      added: (q: Question) => {
        const a = addedAgo(q.createdAt, today, locale);
        return t(a.key, { reason: q.reason ? t(`reason.${q.reason}`) : t('review.none'), n: a.n, day: a.day });
      },
      exam: (me: Pick<Me, 'exam' | 'track'>) => inReadingDirection([me.exam, me.track && t(`track.${me.track}` as Key)].filter(Boolean).join(' '), locale),
      examBody: (exam: Exam) => t(`exam.${exam}`),
    };
  }, [t, locale]);
}
