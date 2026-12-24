import { generateKeyPairSync, type KeyObject, sign as edSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { LIMITS, PRODUCTS } from '@telafi/shared';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { forgetActivity } from '../src/activity.ts';
import { env } from '../src/env.ts';
import { oldPlus } from '../src/users.ts';
import { app, addQuestion, call, pool, ready, signIn } from './helpers.ts';

const panel = generateKeyPairSync('ed25519');
const raw = (k: KeyObject) => (k.export({ format: 'jwk' }) as { x: string }).x;
const signed = async (path: string, json: unknown, over: { at?: number; key?: KeyObject; body?: string } = {}) => {
  const body = JSON.stringify(json);
  const at = String(over.at ?? Date.now());
  const s = edSign(null, Buffer.from(`${at}\n${path}\n${body}`), over.key ?? panel.privateKey).toString('base64url');
  const res = await app.request(path, { method: 'POST', body: over.body ?? body, headers: { 'content-type': 'application/json', 'x-telafi-zaman': at, 'x-telafi-imza': s } });
  return { status: res.status, json: (await res.json()) as any };
};
const visit = (token: string) => call('GET', '/v1/me', { token });

beforeEach(() => { env.STATS_PUBLIC_KEY = raw(panel.publicKey); });

describe('kullanım saati', () => {
  it('aynı saatteki istekler tek satırdır; son görülme dakikada bir ilerler', async () => {
    const u = await signIn('saat@telafi.test');
    const read = async () => (await pool.query(`select last_at, day = (now() at time zone 'Europe/Istanbul')::date as today, hour = extract(hour from now() at time zone 'Europe/Istanbul') as now from activity_hours where user_id = $1`, [u.id])).rows;
    await Promise.all(Array.from({ length: 8 }, () => visit(u.token)));
    const [first, ...rest] = await read();
    expect(rest).toEqual([]);
    expect(first).toMatchObject({ today: true, now: true });
    await visit(u.token);
    expect((await read())[0].last_at).toEqual(first.last_at);
    await pool.query("update activity_hours set last_at = last_at - interval '2 minutes' where user_id = $1", [u.id]);
    await visit(u.token);
    expect((await read())[0].last_at.getTime()).toBeGreaterThanOrEqual(first.last_at.getTime());
  });
  it('oturumsuz istek yazılmaz, hesap silinince kayıt da silinir, bir yıldan eskisi unutulur', async () => {
    expect((await call('GET', '/v1/me')).status).toBe(401);
    const u = await signIn('eski@telafi.test');
    await visit(u.token);
    await pool.query("insert into activity_hours (user_id, day, hour, last_at) values ($1, current_date - 400, 9, now() - interval '400 days')", [u.id]);
    await forgetActivity();
    expect((await pool.query('select 1 from activity_hours where user_id = $1', [u.id])).rowCount).toBe(1);
    await call('DELETE', '/v1/me', { token: u.token });
    expect((await pool.query('select 1 from activity_hours where user_id = $1', [u.id])).rowCount).toBe(0);
  });
  it('ölçümden önceki günler kayıtlı işlerden doldurulur', async () => {
    const u = await signIn('onceki@telafi.test');
    await pool.query("insert into usage_events (user_id, kind, ref, at) values ($1, 'question', gen_random_uuid(), '2026-12-23T21:30:00Z')", [u.id]);
    const sql = await readFile(new URL('../migrations/008_kullanim_saati.sql', import.meta.url), 'utf8');
    await pool.query(`drop table activity_hours; ${sql}`);
    const r = (await pool.query("select day, hour from activity_hours where user_id = $1 and day < '2026-12-25'", [u.id])).rows;
    // 21.30 UTC, Türkiye'de ertesi günün 00.30'u.
    expect(r).toContainEqual({ day: '2026-12-24', hour: 0 });
  });
});

describe('istatistik ucu', () => {
  it('yalnızca panelin imzaladığı, taze ve değiştirilmemiş isteğe yanıt verir', async () => {
    const path = '/yonetim/ozet';
    expect((await signed(path, { days: 30 })).status).toBe(200);
    expect((await call('POST', path, { json: { days: 30 } })).status).toBe(401);
    expect((await signed(path, { days: 30 }, { key: generateKeyPairSync('ed25519').privateKey })).status).toBe(401);
    expect((await signed(path, { days: 30 }, { at: Date.now() - 120_000 })).status).toBe(401);
    expect((await signed(path, { days: 30 }, { at: Date.now() + 120_000 })).status).toBe(401);
    expect((await signed(path, { days: 30 }, { body: '{"days":90}' })).status).toBe(401);
    expect((await signed(path, { days: 5000 })).status).toBe(400);
    for (const missing of [undefined, 'yarim-anahtar']) {
      env.STATS_PUBLIC_KEY = missing;
      expect((await signed(path, { days: 30 })).status).toBe(404);
    }
  });

  let a: { id: string; token: string }, b: typeof a, c: typeof a, d: typeof a;
  const sub = (id: string, where: string, product: string = PRODUCTS.monthly) =>
    pool.query("insert into subscriptions values (gen_random_uuid(),$1,$2,$3, now() + interval '20 days', null, true, now())", [id, product, where]);
  beforeAll(async () => {
    oldPlus[0]!.until = null;
    await pool.query('truncate users cascade');
    await pool.query('truncate store_days');
    a = await ready('ayse.uzun@telafi.test');
    b = await ready('bora@telafi.test', { exam: 'LGS', track: null });
    c = await signIn('cem@telafi.test');
    d = await ready('deneme@telafi.test');
    const rev = await call('POST', '/v1/auth/verify', { json: { email: 'inceleme@telafi.test', code: '424242', timeZone: 'Europe/Istanbul' } });
    await visit(rev.json.token);
    for (const u of [a, b, d]) await visit(u.token);
    await sub(a.id, 'Production');
    await sub(d.id, 'Sandbox');
    const q = await addQuestion(a.token);
    await call('POST', '/v1/attempts', { token: a.token, json: { attempts: [{ questionId: q.id, clientId: crypto.randomUUID(), answer: 'C', at: new Date().toISOString() }, { questionId: q.id, clientId: crypto.randomUUID(), answer: null, at: new Date().toISOString() }] } });
    await pool.query("insert into ai_calls (user_id, kind, model, input_tokens, output_tokens, cost_usd, ok, at) values ($1, 'read', 'x', 1, 1, 0.5, true, now() - interval '70 days')", [a.id]);
    await pool.query("insert into usage_events (user_id, kind, ref) select $1, 'question', gen_random_uuid() from generate_series(1, $2::int)", [b.id, LIMITS.free.questionsPerMonth]);
    await pool.query("update users set created_at = now() - interval '40 days' where id = $1", [c.id]);
    await pool.query("delete from activity_hours where user_id = $1", [c.id]);
    await pool.query("insert into activity_hours (user_id, day, hour, last_at) values ($1, (now() at time zone 'Europe/Istanbul')::date - 20, 21, now() - interval '20 days')", [c.id]);
    await pool.query("insert into store_days values ((now() at time zone 'Europe/Istanbul')::date, 'new', $1, 1, 119990)", [PRODUCTS.monthly]);
  });

  it('özet kişileri, Plus oranını ve aktifleri sayar; inceleme hesabı hiçbir sayıda yoktur', async () => {
    const { json } = await signed('/yonetim/ozet', { days: 30 });
    expect(json.users).toMatchObject({ total: 4, added: 3, addedBefore: 1, plus: 1, monthly: 1, yearly: 0, renewing: 1, testPlus: 1 });
    expect(json.active).toMatchObject({ today: 3, week: 3, month: 4, period: 4 });
    expect(json.questions).toMatchObject({ period: 21, before: 0 });
    expect(json.saved).toEqual({ period: 1, before: 0, total: 1 });
    expect(json.answers).toEqual({ period: 1, correct: 1, before: 0, total: 1, unknown: 1, people: 1 });
    expect(json.measuredFrom).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(json.quota).toEqual({ full: 1, near: 0 });
    expect(json.funnel).toEqual({ joined: 4, exam: 3, consent: 3, question: 2, answer: 1, plus: 1 });
    expect(json.exams).toEqual([{ exam: 'YKS', n: 2 }, { exam: 'LGS', n: 1 }, { exam: null, n: 1 }]);
    expect(json.sales).toMatchObject({ paid: 119.99, events: { new: 1 } });
    expect(json.ai.kinds.find((k: any) => k.kind === 'read')).toMatchObject({ calls: 1, ok: 1 });
    expect(json.daily).toHaveLength(30);
    expect(json.daily.at(-1)).toMatchObject({ active: 3, added: 3, questions: 21, saved: 1, answers: 1 });
    expect(json.hours.reduce((s: number, h: any) => s + h.n, 0)).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(json)).not.toContain('@');
  });
  it('kullanıcı satırında okutulan, kaydedilen, çözülen soru, harcama ve kalan hak vardır; adres gizlenir', async () => {
    const { json } = await signed('/yonetim/kullanicilar', { days: 30 });
    expect(json.total).toBe(4);
    const row = (id: string) => json.rows.find((r: any) => r.id === id);
    expect(row(a.id)).toMatchObject({ email: 'ays•••@telafi.test', plan: 'plus', used: 1, limit: 500, questions: 1, saved: 1, savedTotal: 1, answers: 1, correct: 1, answersTotal: 1, aiCalls: 1, activeDays: 1, exam: 'YKS' });
    expect(row(a.id).aiCostTotal).toBeCloseTo(row(a.id).aiCost + 0.5, 6);
    expect(row(b.id)).toMatchObject({ plan: 'free', used: 20, limit: 20, exam: 'LGS' });
    // Hak ayın birinde değil, kişinin kendi gününde yenilenir.
    const { rows: [own] } = await pool.query("select to_char(now() at time zone 'Europe/Istanbul' + interval '1 month', 'YYYY-MM-DD') as day");
    for (const u of [a, b]) expect(row(u.id).resetsOn).toBe(own.day);
    expect(row(c.id)).toMatchObject({ plan: 'free', used: 0, limit: 20, hour: 21, activeDays: 1, saved: 0, answers: 0, aiCostTotal: 0 });
    expect(row(d.id)).toMatchObject({ plan: 'test' });
    expect(JSON.stringify(json)).not.toContain('ayse.uzun');
  });
  it('süzer, sıralar, arar ve sayfalar', async () => {
    const ids = async (o: object) => (await signed('/yonetim/kullanicilar', { days: 30, ...o })).json.rows.map((r: any) => r.id);
    expect(await ids({ filter: 'plus' })).toEqual([a.id]);
    expect(await ids({ filter: 'full' })).toEqual([b.id]);
    expect(await ids({ filter: 'quiet' })).toEqual([c.id]);
    expect((await ids({ filter: 'free' })).sort()).toEqual([b.id, c.id].sort());
    expect((await ids({ sort: 'questions' })).slice(0, 2)).toEqual([b.id, a.id]);
    for (const sort of ['saved', 'solved']) expect((await ids({ sort }))[0]).toBe(a.id);
    expect(await ids({ q: 'AYSE.uzun' })).toEqual([a.id]);
    expect(await ids({ q: '%' })).toEqual([]);
    const page = (await signed('/yonetim/kullanicilar', { days: 30, size: 3, page: 2 })).json;
    expect(page).toMatchObject({ total: 4, page: 2 });
    expect(page.rows).toHaveLength(1);
  });
  it('tek kullanıcıda açık adres, hak ve gün gün kullanım vardır; soru içeriği yoktur', async () => {
    const { json } = await signed('/yonetim/kullanici', { id: a.id, days: 30 });
    expect(json).toMatchObject({ email: 'ayse.uzun@telafi.test', plan: 'plus', used: 1, limit: 500, pdfs: 0, pdfLimit: 100, aiConsent: true });
    expect(json.daily).toHaveLength(30);
    expect(json.daily.at(-1)).toMatchObject({ active: true, questions: 1, saved: 1, answers: 1, aiCalls: 1 });
    expect(json.hours).toHaveLength(24);
    expect(json.notebook).toEqual({ filled: 0, unknown: 1, correct: 1 });
    expect(JSON.stringify(json)).not.toContain('katı 12');
    expect((await signed('/yonetim/kullanici', { id: crypto.randomUUID(), days: 30 })).status).toBe(404);
    const rev = (await pool.query("select id from users where is_reviewer")).rows[0].id;
    expect((await signed('/yonetim/kullanici', { id: rev, days: 30 })).status).toBe(404);
  });
});
