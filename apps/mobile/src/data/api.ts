import type { ApiError, AttemptInput, ConfirmInput, ErrorCode, Insight, Locale, MathSvg, Me, PdfJob, Question, QuestionSync } from '@telafi/shared';
import { PAGES } from '@telafi/shared';
import { type File, UploadType } from 'expo-file-system';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://telafi.digiones.com').replace(/\/$/, '');
export const pageUrl = (page: keyof typeof PAGES, locale: Locale) => `${API_URL}${PAGES[page]}?dil=${locale}`;

export type FailCode = ErrorCode | 'offline';
export class ApiFail extends Error {
  constructor(public readonly code: FailCode, public readonly status = 0) {
    super(code);
  }
}
export const failCode = (e: unknown): FailCode => (e instanceof ApiFail ? e.code : 'server');

let token: string | null = null;
let onSessionEnd = () => {};
export const setToken = (t: string | null) => { token = t; };
export const onUnauthorized = (fn: () => void) => { onSessionEnd = fn; };
export const authHeaders = (): Record<string, string> => (token ? { authorization: `Bearer ${token}` } : {});

function parse<T>(status: number, body: string, sentToken: string | null): T {
  let json: unknown;
  try { json = JSON.parse(body); } catch { throw new ApiFail('server', status); }
  if (status >= 200 && status < 300) return json as T;
  const code = (json as ApiError | null)?.error ?? 'server';
  // Yanıt gelene kadar başka bir hesaba girilmiş olabilir; yalnızca hâlâ geçerli olan oturum kapatılır.
  if (code === 'unauthorized' && sentToken && sentToken === token) onSessionEnd();
  throw new ApiFail(code, status);
}

async function call<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown, timeout = 20_000): Promise<T> {
  const sent = token;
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
    throw new ApiFail('offline');
  } finally {
    clearTimeout(timer);
  }
  return parse<T>(status, text, sent);
}

type Profile = { locale?: Locale; timeZone?: string; exam?: Me['exam'] & string; track?: string | null; birthYear?: number };

export const api = {
  sendCode: (email: string, locale: Locale) => call<{ ok: true }>('POST', '/v1/auth/code', { email, locale }),
  verify: (email: string, code: string, locale: Locale, timeZone: string) => call<{ token: string; me: Me }>('POST', '/v1/auth/verify', { email, code, locale, timeZone }),
  logout: () => call<{ ok: true }>('POST', '/v1/logout', undefined, 5000),
  me: () => call<Me>('GET', '/v1/me'),
  updateMe: (p: Profile) => call<Me>('PATCH', '/v1/me', p),
  deleteMe: () => call<{ ok: true }>('DELETE', '/v1/me'),
  guardian: (email: string) => call<Me>('POST', '/v1/me/guardian', { email }),
  aiConsent: (granted: boolean) => call<Me>('PUT', '/v1/me/ai-consent', { granted }),
  questions: (since: string | null) => call<QuestionSync>('GET', `/v1/questions${since ? `?since=${encodeURIComponent(since)}` : ''}`, undefined, 30_000),
  question: (id: string) => call<Question>('GET', `/v1/questions/${id}`),
  confirm: (id: string, input: ConfirmInput) => call<Question>('PUT', `/v1/questions/${id}`, input),
  retry: (id: string) => call<Question>('POST', `/v1/questions/${id}/retry`),
  deleteQuestion: (id: string) => call<{ ok: true }>('DELETE', `/v1/questions/${id}`),
  attempts: (attempts: AttemptInput[]) => call<{ questions: Question[] }>('POST', '/v1/attempts', { attempts }),
  math: (texts: string[]) => call<{ math: Record<string, MathSvg> }>('POST', '/v1/math', { texts }),
  insight: () => call<Insight>('GET', '/v1/insight', undefined, 40_000),
  createPdf: (input: { topicIds: string[]; answerKey: boolean; workSpace: boolean }) => call<PdfJob>('POST', '/v1/pdfs', input),
  pdf: (id: string) => call<PdfJob>('GET', `/v1/pdfs/${id}`),
  purchase: (jws: string) => call<Me>('POST', '/v1/purchases', { jws }),

  async upload(clientId: string, photo: File): Promise<Question> {
    const sent = token;
    const r = await photo
      .upload(`${API_URL}/v1/questions`, { uploadType: UploadType.MULTIPART, fieldName: 'photo', mimeType: 'image/jpeg', parameters: { clientId }, headers: authHeaders() })
      .catch(() => { throw new ApiFail('offline'); });
    return parse<Question>(r.status, r.body, sent);
  },
};
