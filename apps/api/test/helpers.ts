import { app } from '../src/app.ts';
import { pool } from '../src/db.ts';
import { type Mail, setTransport } from '../src/mail.ts';
import sharp from 'sharp';
import { type ModelReply, type ModelRequest, setModel } from '../src/ai.ts';
import { type JobName, setEnqueue } from '../src/queue.ts';
import { explainJob, readJob } from '../src/questions.ts';

export const mails: Mail[] = [];
export const jobs: { name: JobName; data: Record<string, unknown> }[] = [];
setTransport(async (m) => { mails.push(m); });
setEnqueue(async (name, data) => { jobs.push({ name, data }); });

/** Modele giden her istek buraya düşer; testte gerçek model çağrılmaz. */
export const asked: ModelRequest[] = [];
export const model: { reply: (r: ModelRequest) => Partial<ModelReply> | Promise<Partial<ModelReply>> } = { reply: () => ({ output: goodRead }) };
setModel(async (r) => {
  asked.push(r);
  return { stop: 'end_turn', output: undefined, usage: { input: 3000, output: 400, cacheRead: 0, cacheWrite: 0 }, ...(await model.reply(r)) };
});
export const goodRead = {
  status: 'ok', topicId: 'tyt-matematik-problemler', text: 'Bir sayının $\\frac{3}{4}$ katı 12 ise bu sayı kaçtır?',
  options: ['12', '14', '16', '18', '20'].map((text, i) => ({ letter: 'ABCDE'[i], text })), figure: null, confidence: 0.96, missing: [] as string[], unsure: [] as string[],
};
export const goodConfirm = {
  exam: 'YKS', topicId: goodRead.topicId, text: goodRead.text, options: goodRead.options, yourAnswer: 'A', correctAnswer: 'C', reason: 'islem', note: '',
};

let ipN = 0;
export async function call(method: string, path: string, opts: { token?: string; json?: unknown; form?: Record<string, string>; multipart?: FormData; ip?: string } = {}) {
  const headers: Record<string, string> = { 'x-forwarded-for': opts.ip ?? `10.0.${Math.floor(++ipN / 250)}.${ipN % 250}` };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  let body: string | FormData | undefined = opts.multipart;
  if (opts.json !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(opts.json); }
  if (opts.form) { headers['content-type'] = 'application/x-www-form-urlencoded'; body = new URLSearchParams(opts.form).toString(); }
  const res = await app.request(path, { method, headers, body });
  const text = await res.text();
  return { status: res.status, text, json: (() => { try { return JSON.parse(text); } catch { return null; } })() };
}
export const lastCode = (to: string) => mails.findLast((m) => m.to === to)!.text.match(/\b\d{6}\b/)![0];
export const lastLink = (to: string) => new URL(mails.findLast((m) => m.to === to)!.text.match(/https?:\S+/)![0]).pathname;

export async function signIn(email: string, patch?: Record<string, unknown>) {
  await call('POST', '/v1/auth/code', { json: { email } });
  const r = await call('POST', '/v1/auth/verify', { json: { email, code: lastCode(email), timeZone: 'Europe/Istanbul' } });
  if (patch) await call('PATCH', '/v1/me', { token: r.json.token, json: patch });
  return { token: r.json.token as string, id: r.json.me.id as string };
}
/** Yetişkin, sınavını seçmiş ve yapay zekâ izni vermiş kullanıcı. */
export async function ready(email: string, patch: Record<string, unknown> = {}) {
  const u = await signIn(email, { birthYear: 2000, exam: 'YKS', track: 'sayisal', ...patch });
  await call('PUT', '/v1/me/ai-consent', { token: u.token, json: { granted: true } });
  return u;
}
let jpeg: Buffer | undefined;
export const photo = async () => (jpeg ??= await sharp({ create: { width: 900, height: 600, channels: 3, background: '#eeeeee' } }).jpeg()
  .withExif({ IFD0: { Artist: 'GIZLI-AD' }, IFD3: { GPSLatitude: '41/1 0/1 0/1', GPSLatitudeRef: 'N' } }).toBuffer());
export async function upload(token: string, clientId = crypto.randomUUID(), body?: Buffer) {
  const f = new FormData();
  f.set('clientId', clientId);
  f.set('photo', new File([new Uint8Array(body ?? (await photo()))], 'soru.jpg', { type: 'image/jpeg' }));
  return call('POST', '/v1/questions', { token, multipart: f });
}
export async function replacePhoto(token: string, id: string, body?: Buffer) {
  const f = new FormData();
  f.set('photo', new File([new Uint8Array(body ?? (await photo()))], 'soru.jpg', { type: 'image/jpeg' }));
  return call('POST', `/v1/questions/${id}/photo`, { token, multipart: f });
}
/** Yükler, okur, onaylar: defterde duran bir soru. */
export async function addQuestion(token: string, confirm: Record<string, unknown> = {}) {
  const q = (await upload(token)).json;
  await readJob(q.id);
  const r = await call('PUT', `/v1/questions/${q.id}`, { token, json: { ...goodConfirm, ...confirm } });
  if (r.status !== 200) throw new Error(`onaylanmadı: ${r.text}`);
  return r.json;
}
export { app, explainJob, pool, readJob };
