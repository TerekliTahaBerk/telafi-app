import type { ApiError, AttemptInput, ConfirmInput, ErrorCode, Insight, MathSvg, Me, PdfJob, Question, QuestionSync } from '@telafi/shared';
import { PAGES } from '@telafi/shared';
import { type File, UploadType } from 'expo-file-system';
import { expo } from '../../app.json';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://telafi.digiones.com').replace(/\/$/, '');
export const pageUrl = (page: keyof typeof PAGES) => `${API_URL}${PAGES[page]}`;

export type FailCode = ErrorCode | 'offline';
export class ApiFail extends Error {
  constructor(public readonly code: FailCode, public readonly status = 0) {
    super(code);
  }
}
let unexpected = (_: unknown) => {};
export const onUnexpected = (fn: typeof unexpected) => { unexpected = fn; };
/** Sunucunun bilinen yanıtı değilse uygulamanın kendi hatasıdır; kullanıcı "ters gitti" görür, hata da kaydedilir. */
export function failCode(e: unknown): FailCode {
  if (e instanceof ApiFail) return e.code;
  unexpected(e);
  return 'server';
}

let miss = (_message: string, _since: number) => {};
/** Sunucudan yanıt alınamadı. `since`: isteğin başladığı an. */
export const onMiss = (fn: typeof miss) => { miss = fn; };
let misses = 0;
/** Tek bir kopma mobil ağda olağandır; arka arkaya ikincisi haber verilir. */
const missed = (message: string, since: number) => { if (++misses > 1) miss(message, since); };

let token: string | null = null;
let onSessionEnd = () => {};
export const setToken = (t: string | null) => { token = t; };
export const onUnauthorized = (fn: () => void) => { onSessionEnd = fn; };
export const authHeaders = (): Record<string, string> => ({ 'x-telafi-surum': expo.version, ...(token ? { authorization: `Bearer ${token}` } : {}) });

function parse<T>(status: number, body: string, sentToken: string | null, since: number): T {
  misses = 0;
  let json: unknown;
  try { json = JSON.parse(body); } catch {
    miss(`Sunucu yanıtı okunamadı (${status})`, since);
    throw new ApiFail('server', status);
  }
  if (status >= 200 && status < 300) return json as T;
  const code = (json as ApiError | null)?.error ?? 'server';
  // Yanıt gelene kadar başka bir hesaba girilmiş olabilir; yalnızca hâlâ geçerli olan oturum kapatılır.
  if (code === 'unauthorized' && sentToken && sentToken === token) onSessionEnd();
  throw new ApiFail(code, status);
}

async function call<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, timeout = 20_000): Promise<T> {
  const sent = token, since = Date.now();
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  let status: number;
  let text: string;
  try {
    const r = await fetch(`${API_URL}${path}`, {
      method,
      headers: { ...authHeaders(), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: abort.signal,
    });
    status = r.status;
    text = await r.text();
  } catch {
    missed(abort.signal.aborted ? 'Zaman aşımı' : 'Bağlantı kurulamadı', since);
    throw new ApiFail('offline');
  } finally {
    clearTimeout(timer);
  }
  return parse<T>(status, text, sent, since);
}

type Profile = { timeZone?: string; exam?: Me['exam'] & string; track?: string | null };

export const api = {
  sendCode: (email: string) => call<{ ok: true }>('POST', '/v1/auth/code', { email }),
  verify: (email: string, code: string, timeZone: string) => call<{ token: string; me: Me }>('POST', '/v1/auth/verify', { email, code, timeZone }),
  logout: () => call<{ ok: true }>('POST', '/v1/logout', undefined, 5000),
  me: () => call<Me>('GET', '/v1/me'),
  updateMe: (p: Profile) => call<Me>('PATCH', '/v1/me', p),
  deleteMe: () => call<{ ok: true }>('DELETE', '/v1/me'),
  aiConsent: (granted: boolean) => call<Me>('PUT', '/v1/me/ai-consent', { granted }),
  questions: (since: string | null) => call<QuestionSync>('GET', `/v1/questions${since ? `?since=${encodeURIComponent(since)}` : ''}`, undefined, 30_000),
  question: (id: string) => call<Question>('GET', `/v1/questions/${id}`),
  confirm: (id: string, input: ConfirmInput) => call<Question>('PUT', `/v1/questions/${id}`, input),
  /** Elle yazılan yeni soru. Aynı numarayla yeniden gönderilirse ikinci soru açılmaz. */
  write: (clientId: string, input: ConfirmInput) => call<Question>('PUT', `/v1/questions/manual/${clientId}`, input),
  retry: (id: string) => call<Question>('POST', `/v1/questions/${id}/retry`),
  deleteQuestion: (id: string) => call<{ ok: true }>('DELETE', `/v1/questions/${id}`),
  attempts: (attempts: AttemptInput[]) => call<{ questions: Question[] }>('POST', '/v1/attempts', { attempts }),
  math: (texts: string[]) => call<{ math: Record<string, MathSvg> }>('POST', '/v1/math', { texts }),
  insight: () => call<Insight>('GET', '/v1/insight', undefined, 40_000),
  createPdf: (input: { topicIds: string[]; answerKey: boolean; workSpace: boolean }) => call<PdfJob>('POST', '/v1/pdfs', input),
  pdf: (id: string) => call<PdfJob>('GET', `/v1/pdfs/${id}`),
  purchase: (jws: string) => call<Me>('POST', '/v1/purchases', { jws }),

  upload: (clientId: string, photo: File) => sendPhoto('/v1/questions', photo, { clientId }),
  /** Aynı sorunun fotoğrafını değiştirir; soru baştan okunur, haktan ikinci kez düşmez. */
  replacePhoto: (id: string, photo: File) => sendPhoto(`/v1/questions/${id}/photo`, photo),
};

/** Arka plan oturumu: uygulamadan çıkılsa da başlamış yükleme sürer. */
async function sendPhoto(path: string, photo: File, parameters: Record<string, string> = {}): Promise<Question> {
  const sent = token, since = Date.now();
  const r = await photo
    .upload(`${API_URL}${path}`, { uploadType: UploadType.MULTIPART, sessionType: 'background', fieldName: 'photo', mimeType: 'image/jpeg', parameters, headers: authHeaders() })
    .catch(() => { missed('Fotoğraf gönderilemedi', since); throw new ApiFail('offline'); });
  return parse<Question>(r.status, r.body, sent, since);
}
