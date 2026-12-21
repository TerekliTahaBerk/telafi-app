/** Sınav adları her dilde aynı kalır, çevrilmez. */
export const EXAMS = ['YKS', 'LGS', 'ALES', 'KPSS'] as const;
export type Exam = (typeof EXAMS)[number];

export const TRACKS = {
  YKS: ['sayisal', 'esit-agirlik', 'sozel', 'dil'],
  LGS: ['7-sinif', '8-sinif'],
  ALES: ['sayisal', 'sozel', 'esit-agirlik'],
  KPSS: ['lisans', 'on-lisans', 'ortaogretim'],
} as const satisfies Record<Exam, readonly string[]>;
export type Track = (typeof TRACKS)[Exam][number];

export const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
export type Letter = (typeof LETTERS)[number];

export const optionCount = (exam: Exam) => (exam === 'LGS' ? 4 : 5);
export const lettersFor = (exam: Exam): readonly Letter[] => LETTERS.slice(0, optionCount(exam));
export const isTrackOf = (exam: Exam, track: string) => (TRACKS[exam] as readonly string[]).includes(track);

/** Neden yapamadın? Sıra tasarımdaki sırayla aynı. */
export const REASONS = ['bilgi', 'islem', 'dikkat', 'sure'] as const;
export type Reason = (typeof REASONS)[number];

export const LOCALES = ['tr', 'en', 'de', 'ar', 'ru'] as const;
export type Locale = (typeof LOCALES)[number];
export const isRtl = (l: Locale) => l === 'ar';
/** "de-AT" gibi bir etiketi desteklenen dile çevirir; tanımıyorsa İngilizce. */
export function pickLocale(tags: readonly (string | null | undefined)[]): Locale {
  for (const tag of tags) {
    const base = tag?.toLowerCase().split(/[-_]/)[0];
    if (base && (LOCALES as readonly string[]).includes(base)) return base as Locale;
  }
  return 'en';
}
