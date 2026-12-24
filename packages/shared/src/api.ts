import { z } from 'zod';
import { EXAMS, LETTERS, REASONS } from './exams.ts';
import { PDF_MAX_QUESTIONS } from './limits.ts';

export const zExam = z.enum(EXAMS);
export const zLetter = z.enum(LETTERS);
export const zReason = z.enum(REASONS);
export const zEmail = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** 0-1 arası oranlar: fotoğrafın sol üst köşesine göre. */
export const zBox = z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() });
export const zOption = z.object({ letter: zLetter, text: z.string().max(1000) });

export const ERROR_CODES = [
  'bad_request', 'unauthorized', 'forbidden', 'not_found', 'rate_limited', 'server',
  'code_wrong', 'code_expired', 'code_locked', 'mail_failed',
  'guardian_required', 'guardian_same_email', 'ai_consent_required',
  'quota_questions', 'quota_pdf', 'photo_invalid', 'not_editable', 'purchase_invalid', 'purchase_other_account',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
export type ApiError = { error: ErrorCode; message?: string };

/** queued -> reading -> review -> active. Okunamayanlar failed. `reading` sırasında önce text, sonra options dolar. */
export const QUESTION_STATUSES = ['queued', 'reading', 'review', 'failed', 'active'] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export type Box = z.infer<typeof zBox>;
export type Option = z.infer<typeof zOption>;
/** LaTeX parçasının SVG hali. Boyutlar em cinsinden, depth taban çizgisinin altında kalan kısım. */
export type MathSvg = { svg: string; width: number; height: number; depth: number };

export type Question = {
  id: string;
  clientId: string;
  status: QuestionStatus;
  failure: 'unreadable' | 'not_question' | 'multiple' | 'temporary' | null;
  exam: (typeof EXAMS)[number] | null;
  topicId: string | null;
  text: string;
  options: Option[];
  math: Record<string, MathSvg>;
  hasFigure: boolean;
  confidence: number | null;
  /** Fotoğrafta görünmeyen şıklar; yalnızca okunamayan soruda dolu olabilir. */
  missing: (typeof LETTERS)[number][];
  /** Metinde ya da şıklarda emin olunmayan yerler, geçtiği gibi. */
  unsure: string[];
  photoUrl: string | null;
  yourAnswer: (typeof LETTERS)[number] | null;
  correctAnswer: (typeof LETTERS)[number] | null;
  reason: (typeof REASONS)[number] | null;
  note: string;
  explanation: string | null;
  hint: string | null;
  /** mismatch: model başka bir şıkka ulaştı; açıklama yazılmaz, kullanıcı doğru cevabı denetler. */
  explanationStatus: 'none' | 'pending' | 'ready' | 'mismatch' | 'failed';
  stage: number;
  filled: boolean;
  dueOn: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Me = {
  id: string;
  email: string;
  exam: (typeof EXAMS)[number] | null;
  track: string | null;
  birthYear: number | null;
  isMinor: boolean;
  guardian: { status: 'not_needed' | 'missing' | 'pending' | 'approved' | 'revoked'; email: string | null };
  aiConsent: boolean;
  plan: 'free' | 'plus';
  planUntil: string | null;
  planAutoRenew: boolean;
  appAccountToken: string;
  usage: { questions: number; questionLimit: number; pdfs: number; pdfLimit: number; resetsOn: string };
};

export const zConfirm = z.object({
  exam: zExam,
  topicId: z.string().max(120),
  text: z.string().trim().min(1).max(6000),
  options: z.array(zOption).min(4).max(5),
  yourAnswer: zLetter.nullable(),
  correctAnswer: zLetter,
  reason: zReason,
  note: z.string().trim().max(500).default(''),
});
export type ConfirmInput = z.infer<typeof zConfirm>;

/** `answer` null ise öğrenci "Bilemedim" demiştir; yanlış sayılır. */
export const zAttempt = z.object({ questionId: z.uuid(), clientId: z.uuid(), answer: zLetter.nullable(), at: z.iso.datetime({ offset: true }) });
export type AttemptInput = z.infer<typeof zAttempt>;

/** `since` verilirse yalnızca değişenler gelir; `ids` defterde duran soruların tam listesidir, olmayan silinmiştir. */
export type QuestionSync = { at: string; ids: string[]; questions: Question[] };

export type InsightStats = {
  total: number;
  reasons: Record<(typeof REASONS)[number], number>;
  topics: { topicId: string; open: number; filled: number; total: number }[];
  recovered: { topicId: string; filled: number; total: number } | null;
};
export type InsightCharts = {
  /** Son 8 hafta, eskiden yeniye; sonuncusu bu hafta. */
  weeks: { start: string; added: number; filled: number }[];
  /** Son 28 günde eklenen soru ve verilen cevap sayısı; boş günler yoktur. */
  days: { day: string; n: number }[];
  /** Soru son görüldükten en az `days` gün sonra verilen cevaplar. Plus'a ait, ücretsizde null. */
  memory: { days: number; asked: number; right: number }[] | null;
};
export type Insight = {
  weekStart: string;
  enough: boolean;
  stats: InsightStats;
  /** Telefonda saklanan eski yanıtta bulunmayabilir. */
  charts?: InsightCharts;
  /** Haftanın tek cümlesi. Sayılar koddan, cümle modelden; model yoksa null ve uygulama şablon gösterir. */
  sentence: string | null;
  /** Plus: ders ders ipucu. Ücretsizde boş. */
  subjects: { subjectId: string; sentence: string }[];
};

export const zPdfRequest = z.object({
  /** Her konuda en az bir soru vardır; soru sınırı kadar konu seçilebilir. */
  topicIds: z.array(z.string().max(120)).min(1).max(PDF_MAX_QUESTIONS),
  answerKey: z.boolean().default(true),
  workSpace: z.boolean().default(true),
});
export type PdfJob = { id: string; status: 'queued' | 'done' | 'failed'; count: number; /** Dizilmeye hazır soru sayısı. */ ready: number; url: string | null; emailedAt: string | null; createdAt: string };

/** StoreKit 2'nin imzaladığı işlem. Hak, istemcinin söylediğine göre değil bu imzaya göre verilir. */
export const zPurchase = z.object({ jws: z.string().min(100).max(20_000) });

/** Tarayıcıda açılan sayfalar. */
export const PAGES = { privacy: '/gizlilik', notice: '/aydinlatma', terms: '/kosullar', support: '/destek' } as const;
/*
 * Uçlar (hepsi oturum ister, /v1/auth/* dışında):
 * GET/PATCH/DELETE /v1/me · POST /v1/me/guardian · PUT /v1/me/ai-consent · GET /v1/me/export (zip) · POST /v1/logout
 * GET /v1/questions?since= · POST /v1/questions (multipart: clientId, photo) · GET/PUT/DELETE /v1/questions/:id · POST /v1/questions/:id/retry · POST /v1/questions/:id/photo (multipart: photo)
 * PUT /v1/questions/manual/:clientId (elle yazılan yeni soru) · POST /v1/attempts (bozuk kayıtlar atlanır, hepsi bozuksa bad_request) · POST /v1/math · GET /v1/insight
 * POST /v1/pdfs · GET /v1/pdfs/:id · POST /v1/purchases (Me döner)
 */
