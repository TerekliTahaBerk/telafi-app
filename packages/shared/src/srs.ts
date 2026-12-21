/** Aralıklı tekrar: 1, 3, 7, 15, 30 gün. Tarihler kullanıcının yerel günüdür (YYYY-AA-GG). */
export const INTERVALS = [1, 3, 7, 15, 30] as const;

export type SrsState = {
  /** Şu an beklenen aralığın sırası (0-4). 5: bütün aralıklar bitti. */
  stage: number;
  /** Tasarımdaki yuvarlak: son cevap doğruysa dolu. */
  filled: boolean;
  /** Sıradaki tekrar günü; bütün aralıklar bittiyse null. */
  dueOn: string | null;
};

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function localDay(at: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
}

export const initialSrs = (today: string): SrsState => ({ stage: 0, filled: false, dueOn: addDays(today, INTERVALS[0]) });

/**
 * Yanlış cevap başa döndürür ve yuvarlağı açar. Doğru cevap yuvarlağı doldurur;
 * aralık yalnızca günü gelmişse ilerler. Böylece aynı gün üst üste çözmek takvimi atlatmaz.
 */
export function answerSrs(s: SrsState, correct: boolean, today: string): SrsState {
  if (!correct) return initialSrs(today);
  if (s.dueOn === null || today < s.dueOn) return { ...s, filled: true };
  const stage = s.stage + 1;
  const days = INTERVALS[stage];
  return { stage, filled: true, dueOn: days === undefined ? null : addDays(today, days) };
}
