import { z } from 'zod';
import { EXAMS, LETTERS, LOCALES, REASONS } from './exams.ts';

export const zExam = z.enum(EXAMS);
export const zLetter = z.enum(LETTERS);
export const zLocale = z.enum(LOCALES);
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

/** queued -> reading -> review -> active. Okunamayanlar failed. */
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
  locale: (typeof LOCALES)[number];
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

export const zAttempt = z.object({ questionId: z.uuid(), clientId: z.uuid(), answer: zLetter, at: z.iso.datetime({ offset: true }) });
export type AttemptInput = z.infer<typeof zAttempt>;

/** `since` verilirse yalnızca değişenler gelir; `ids` defterde duran soruların tam listesidir, olmayan silinmiştir. */
export type QuestionSync = { at: string; ids: string[]; questions: Question[] };

export type InsightStats = {
  total: number;
  reasons: Record<(typeof REASONS)[number], number>;
  topics: { topicId: string; open: number; filled: number; total: number }[];
  recovered: { topicId: string; filled: number; total: number } | null;
};
export type Insight = {
  weekStart: string;
  enough: boolean;
  stats: InsightStats;
  /** Haftanın tek cümlesi. Sayılar koddan, cümle modelden; model yoksa null ve uygulama şablon gösterir. */
  sentence: string | null;
  /** Plus: ders ders ipucu. Ücretsizde boş. */
  subjects: { subjectId: string; sentence: string }[];
};

export const zPdfRequest = z.object({
  topicIds: z.array(z.string().max(120)).min(1).max(60),
  answerKey: z.boolean().default(true),
  workSpace: z.boolean().default(true),
});
export type PdfJob = { id: string; status: 'queued' | 'done' | 'failed'; count: number; url: string | null; emailedAt: string | null; createdAt: string };
