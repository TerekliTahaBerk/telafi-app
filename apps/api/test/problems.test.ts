import { generateKeyPairSync, sign as edSign } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/env.ts';
import { cleanMessage as clean, cleanStack } from '@telafi/shared';
import { forgetProblems, report } from '../src/problems.ts';
import { storage } from '../src/storage.ts';
import { app, addQuestion, call, goodRead, model, pool, readJob, ready, signIn, upload } from './helpers.ts';

const panel = generateKeyPairSync('ed25519');
const ask = async (path: string, json: unknown) => {
  const body = JSON.stringify(json), at = String(Date.now());
  const s = edSign(null, Buffer.from(`${at}\n${path}\n${body}`), panel.privateKey).toString('base64url');
  const res = await app.request(path, { method: 'POST', body, headers: { 'content-type': 'application/json', 'x-telafi-zaman': at, 'x-telafi-imza': s } });
  return { status: res.status, json: (await res.json()) as any };
};
const list = async (days = 7) => (await ask('/yonetim/hatalar', { days })).json;
const send = (errors: unknown[], o: { token?: string; version?: string; ip?: string; os?: string } = {}) => app.request('/v1/errors', {
  method: 'POST', body: JSON.stringify({ os: o.os ?? 'iOS 26.2', errors }),
  headers: { 'content-type': 'application/json', 'x-forwarded-for': o.ip ?? '10.9.9.9', ...(o.version ? { 'x-telafi-surum': o.version } : {}), ...(o.token ? { authorization: `Bearer ${o.token}` } : {}) },
});
const appError = { kind: 'action', place: 'question/[id]', message: "Cannot read property 'x' of undefined", stack: 'TypeError: x\n    at save (main.jsbundle:1:123456)', at: new Date().toISOString(), n: 1 };

beforeEach(async () => {
  env.STATS_PUBLIC_KEY = (panel.publicKey.export({ format: 'jwk' }) as { x: string }).x;
  model.reply = () => ({ output: goodRead });
  await pool.query('truncate errors cascade');
  await pool.query("delete from rate_events where key like 'hata:%'");
  await pool.query('delete from questions');
});

describe('metin temizliği', () => {
  it('adres, numara ve uzun metin kayda girmez; aynı hata aynı satırda toplanır', () => {
    expect(clean('kisi@ornek.test için 0f8fad5b-d9cb-469f-a165-70867728950e bulunamadı, süre 1766620800')).toBe('… için … bulunamadı, süre …');
    expect(clean('https://telafi.digiones.com/dosya/abc?e=1&s=gizli açılmadı')).toBe('https://telafi.digiones.com/dosya/abc açılmadı');
    expect(clean(`beklenmeyen "${'soru metni '.repeat(12)}"`)).toBe('beklenmeyen "…"');
    expect(clean('Bearer abcdefghijklmnopqrstuvwxyz012345')).toBe('Bearer …');
    expect(clean('x'.repeat(900)).length).toBeLessThanOrEqual(300);
  });
  it('yığından yalnızca kod satırları kalır, konumları bozulmaz', () => {
    expect(cleanStack('Error: kisi@ornek.test\n    at save (main.jsbundle:1:1234567)\n    at run (address at /a/0f8fad5b-d9cb-469f-a165-70867728950e/main.jsbundle:1:99)\nsoru metni'))
      .toBe('at save (main.jsbundle:1:1234567)\nat run (main.jsbundle:1:99)');
  });
});

describe('uygulamanın bildirdiği hatalar', () => {
  it('aynı hata tek satırdır; kişi, kez ve sürüm sayılır', async () => {
    const a = await signIn('hata-a@telafi.test'), b = await signIn('hata-b@telafi.test');
    expect((await send([appError, appError], { token: a.token, version: '1.0.3' })).status).toBe(200);
    await send([{ ...appError, n: 3 }], { token: b.token, version: '1.0.4' });
    const r = await list();
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ source: 'app', kind: 'action', place: 'question/[id]', message: appError.message, n: 5, people: 2, versions: ['1.0.4', '1.0.3'] });
    expect(r.total).toMatchObject({ n: 5, app: 5, server: 0, people: 2, before: 0 });
    expect(r.daily.at(-1)).toMatchObject({ app: 5, server: 0 });
  });
  it('oturumsuz da gelir ama kişi sayılmaz', async () => {
    expect((await send([{ ...appError, place: 'welcome' }])).status).toBe(200);
    expect((await list()).rows[0]).toMatchObject({ place: 'welcome', n: 1, people: 0, versions: [] });
  });
  it('bozuk kayıt sağlamı götürmez; tanınmayan tür ve ekran adı yazılmaz', async () => {
    expect((await send([{ kind: 'uydurma', message: 'x' }, { ...appError, place: 'kisi@ornek.test sorusu' }, 5])).status).toBe(200);
    const r = await list();
    expect(r.rows.map((x: any) => [x.kind, x.place])).toEqual([['action', '']]);
  });
  it('çevrimdışıyken olan hata kendi gününe yazılır; gelecek ve çok eski tarih bugüne alınır', async () => {
    const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
    await send([{ ...appError, at: day(2) }, { ...appError, at: day(-3) }, { ...appError, at: day(400) }]);
    const { daily } = await list();
    expect([daily.at(-3).app, daily.at(-1).app]).toEqual([1, 2]);
  });
  it('bir adres saatte sınırlı bildirim yollar', async () => {
    const all = await Promise.all(Array.from({ length: 34 }, () => send([appError], { ip: '10.8.8.8' })));
    expect(all.filter((r) => r.status === 200)).toHaveLength(30);
    expect(all.filter((r) => r.status === 429)).toHaveLength(4);
  });
  it('hesap silinince kişinin hata kayıtları da silinir', async () => {
    const u = await signIn('hata-sil@telafi.test');
    await send([appError], { token: u.token });
    await call('DELETE', '/v1/me', { token: u.token });
    expect((await pool.query('select 1 from error_hits')).rowCount).toBe(0);
    expect((await list()).rows).toEqual([]);
  });
});

describe('sunucunun kendi hataları', () => {
  it('beklenmeyen hata yol kalıbı ve sürümle yazılır, yoldaki numara yazılmaz', async () => {
    const u = await signIn('hata-500@telafi.test');
    const id = crypto.randomUUID();
    await pool.query('alter table questions rename to questions_x');
    const res = await app.request(`/v1/questions/${id}`, { headers: { authorization: `Bearer ${u.token}`, 'user-agent': 'Telafi/202612240836 CFNetwork/3860.300.31 Darwin/25.2.0' } });
    await pool.query('alter table questions_x rename to questions');
    expect(res.status).toBe(500);
    const { rows } = await list();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ source: 'server', kind: 'request', place: 'GET /v1/questions/:id', message: 'relation "questions" does not exist', people: 1, versions: ['1.0.2'] });
  });
  it('uygulamanın bozuk isteği alan adıyla yazılır; oturumsuz istek ve sıradan ret yazılmaz', async () => {
    const u = await ready('hata-400@telafi.test');
    const q = await addQuestion(u.token);
    expect((await call('PUT', `/v1/questions/${q.id}`, { token: u.token, json: { reason: 5 } })).status).toBe(400);
    await call('POST', '/v1/auth/code', { json: { email: 'bozuk' } });
    await call('GET', `/v1/questions/${crypto.randomUUID()}`, { token: u.token });
    const { rows } = await list();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: 'rejected', place: 'PUT /v1/questions/:id', people: 1 });
    expect(rows[0].message).toContain('reason');
  });
  it('yapay zekâ yanıt vermezse bir kez yazılır; okunamayan fotoğraf hata sayılmaz, ayrı durur', async () => {
    const u = await ready('hata-ai@telafi.test');
    model.reply = () => { throw Object.assign(new Error('gizli içerik'), { name: 'OverloadedError', status: 529 }); };
    await readJob((await upload(u.token)).json.id);
    model.reply = () => ({ output: { ...goodRead, status: 'not_question' } });
    await readJob((await upload(u.token)).json.id);
    const r = await list();
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ source: 'server', kind: 'ai', place: 'read', message: 'OverloadedError 529', people: 1 });
    expect(r.photos).toMatchObject({ reads: 1, not_question: 1, unreadable: 0, multiple: 0 });
    expect(r.total.n).toBe(1);
  });
  it('okuma sırasında depo düşerse okuma hatası yazılır', async () => {
    const u = await ready('hata-depo@telafi.test');
    const q = (await upload(u.token)).json;
    const get = storage.get;
    storage.get = async () => { throw new Error('depo kapalı'); };
    await readJob(q.id).finally(() => { storage.get = get; });
    expect((await list()).rows[0]).toMatchObject({ kind: 'read', message: 'depo kapalı', people: 1 });
  });
  it('kayıt yazılamazsa asıl iş etkilenmez', async () => {
    await expect(report({ source: 'server', kind: 'job', place: 'x', message: 'y', userId: 'uuid değil' })).resolves.toBeUndefined();
  });
});

describe('panel', () => {
  it('ayrıntıda kişiler kısaltılmış adresle, yığın ve sürümle görünür', async () => {
    const u = await signIn('hatali.kisi@telafi.test');
    await send([appError], { token: u.token, version: '1.0.3' });
    const { id } = (await list()).rows[0];
    const { json } = await ask('/yonetim/hata', { id, days: 7 });
    expect(json).toMatchObject({ id, n: 1, affected: 1, stack: 'at save (main.jsbundle:1:123456)', versions: [{ version: '1.0.3', os: 'iOS 26.2', n: 1, people: 1 }], people: [{ id: u.id, email: 'hat•••@telafi.test', n: 1, reviewer: false }] });
    expect(json.daily).toHaveLength(7);
    expect((await ask('/yonetim/hata', { id: crypto.randomUUID(), days: 7 })).status).toBe(404);
  });
  it('kişinin sayfası ve genel bakış yaşadığı hatayı bilir', async () => {
    const u = await signIn('hata-kisi@telafi.test');
    await send([appError], { token: u.token });
    expect((await ask('/yonetim/kullanici', { id: u.id, days: 7 })).json.errors).toMatchObject([{ kind: 'action', place: 'question/[id]', n: 1 }]);
    expect((await ask('/yonetim/ozet', { days: 7 })).json.errors).toEqual({ period: 1, people: 1 });
  });
  it('imzasız okunmaz', async () => {
    for (const path of ['/yonetim/hatalar', '/yonetim/hata']) expect((await call('POST', path, { json: { days: 7 } })).status).toBe(401);
  });
  it('90 günden eski kayıt silinir', async () => {
    await send([appError]);
    await pool.query("update error_hits set day = day - 91");
    await forgetProblems();
    expect((await pool.query('select 1 from errors')).rowCount).toBe(0);
  });
});
