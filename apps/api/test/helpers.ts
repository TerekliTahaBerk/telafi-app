import { app } from '../src/app.ts';
import { pool } from '../src/db.ts';
import { type Mail, setTransport } from '../src/mail.ts';
import { type JobName, setEnqueue } from '../src/queue.ts';

export const mails: Mail[] = [];
export const jobs: { name: JobName; data: Record<string, unknown> }[] = [];
setTransport(async (m) => { mails.push(m); });
setEnqueue(async (name, data) => { jobs.push({ name, data }); });

let ipN = 0;
export async function call(method: string, path: string, opts: { token?: string; json?: unknown; form?: Record<string, string>; ip?: string } = {}) {
  const headers: Record<string, string> = { 'x-forwarded-for': opts.ip ?? `10.0.${Math.floor(++ipN / 250)}.${ipN % 250}` };
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  let body: string | undefined;
  if (opts.json !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(opts.json); }
  if (opts.form) { headers['content-type'] = 'application/x-www-form-urlencoded'; body = new URLSearchParams(opts.form).toString(); }
  const res = await app.request(path, { method, headers, body });
  const text = await res.text();
  return { status: res.status, text, json: (() => { try { return JSON.parse(text); } catch { return null; } })() };
}
export const lastCode = (to: string) => mails.findLast((m) => m.to === to)!.text.match(/\b\d{6}\b/)![0];
export const lastLink = (to: string) => new URL(mails.findLast((m) => m.to === to)!.text.match(/https?:\S+/)![0]).pathname;

export async function signIn(email: string, patch?: Record<string, unknown>) {
  await call('POST', '/v1/auth/code', { json: { email, locale: 'tr' } });
  const r = await call('POST', '/v1/auth/verify', { json: { email, code: lastCode(email), locale: 'tr', timeZone: 'Europe/Istanbul' } });
  if (patch) await call('PATCH', '/v1/me', { token: r.json.token, json: patch });
  return { token: r.json.token as string, id: r.json.me.id as string };
}
export { pool };
