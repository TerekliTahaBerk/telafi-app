export const LIMITS = {
  free: { questionsPerMonth: 20, pdfPerMonth: 1 },
  /** PDF'te "sınırsız", makul kullanım sınırıyla: günde 10, ayda 100. */
  plus: { questionsPerMonth: 200, pdfPerMonth: 100, pdfPerDay: 10 },
} as const;
export const PDF_MAX_QUESTIONS = 100;
export const PDF_LINK_DAYS = 7;
export const CODE_MINUTES = 10;
export const INSIGHT_MIN_QUESTIONS = 5;
export const PRODUCTS = { monthly: 'com.digiones.telafi.plus.aylik', yearly: 'com.digiones.telafi.plus.yillik' } as const;
export const TERMS_VERSION = '2026-12-25';
export const AI_CONSENT_VERSION = '2026-12-25';
/** Sayfa metni değişince ilerler; yapay zekâ izninin kapsamı değişmedikçe izin sürümü aynı kalır. */
export const PRIVACY_VERSION = '2026-12-26';
export const NOTICE_VERSION = '2026-12-26';

/** Bunun altında okuma "emin değil" sayılır: ekranda uyarı çıkar, PDF'te temizlenmiş fotoğraf kullanılır. */
export const LOW_CONFIDENCE = 0.75;
