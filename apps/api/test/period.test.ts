import { LIMITS, PRODUCTS } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { call, pool, ready, upload } from './helpers.ts';

const TR = (s: string) => new Date(`${s}+03:00`);
/** Kişinin kayıt gününü geriye alır; kayıt saati günün ortasıdır. */
const joined = (id: string, ago: string) => pool.query(
  "update users set created_at = (date_trunc('day', now() at time zone 'Europe/Istanbul') - $2::interval + interval '14 hours') at time zone 'Europe/Istanbul' where id = $1", [id, ago]);
const used = (id: string, ago: string, n = 1, kind = 'question') =>
  pool.query("insert into usage_events (user_id, kind, ref, at) select $1, $3, gen_random_uuid(), now() - $2::interval from generate_series(1, $4::int)", [id, ago, kind, n]);
const subscribe = (id: string, started: string, ends: string, over: { product?: string; revoked?: string } = {}) => pool.query(
  `insert into subscriptions (original_transaction_id, user_id, product_id, environment, started_at, expires_at, revoked_at, signed_at)
   values (gen_random_uuid(), $1, $4, 'Production', now() + $2::interval, now() + $3::interval, now() + $5::interval, now())`, [id, started, ends, over.product ?? PRODUCTS.monthly, over.revoked ?? null]);
const usage = async (token: string) => (await call('GET', '/v1/me', { token })).json.usage;
/** Verilen SQL ifadesinin Türkiye'deki günü. */
const day = async (sql: string) => (await pool.query(`select to_char(${sql}, 'YYYY-MM-DD') as d from (select now() at time zone 'Europe/Istanbul' as t) x`)).rows[0].d;

describe('aylık hak dönemi', () => {
  it.each([
    ['ilk ayın son dakikası', '2026-12-25T00:00', '2027-01-24T23:59', '2026-12-25T00:00', '2027-01-25T00:00'],
    ['yenilendiği an', '2026-12-25T00:00', '2027-01-25T00:00', '2027-01-25T00:00', '2027-02-25T00:00'],
    ['yıl sonra', '2026-12-25T00:00', '2028-03-01T10:00', '2028-02-25T00:00', '2028-03-25T00:00'],
    ['ayın 31’i, kısa ay gelmeden', '2027-01-31T09:00', '2027-02-28T08:59', '2027-01-31T09:00', '2027-02-28T09:00'],
    ['ayın 31’i, kısa ayda', '2027-01-31T09:00', '2027-02-28T09:00', '2027-02-28T09:00', '2027-03-31T09:00'],
    ['ayın 31’i, sonraki uzun ayda yine 31', '2027-01-31T09:00', '2027-03-31T09:00', '2027-03-31T09:00', '2027-04-30T09:00'],
    ['yenilemesi erken bildirilen abonelik', '2027-02-01T09:00', '2027-01-31T20:00', '2027-01-01T09:00', '2027-02-01T09:00'],
  ])('%s', async (_, anchor, at, from, next) => {
    const { rows: [r] } = await pool.query('select * from quota_period($1, $2)', [TR(anchor), TR(at)]);
    expect([r.from_at, r.next_at]).toEqual([TR(from), TR(next)]);
  });

  it('ücretsiz hak kayıt gününden sayılır, ayın birinden değil', async () => {
    const u = await ready('donem-yeni@telafi.test');
    expect(await usage(u.token)).toMatchObject({ questions: 0, resetsOn: await day("t + interval '1 month'") });
    await joined(u.id, '10 days');
    await used(u.id, '10 days', 2);
    await used(u.id, '1 minute', 3);
    expect(await usage(u.token)).toMatchObject({ questions: 5, resetsOn: await day("date_trunc('day', t) - interval '10 days' + interval '1 month'") });
  });

  it('bir ay dolunca hak yenilenir, yeniden soru eklenir ve PDF istenir', async () => {
    const u = await ready('donem-dolan@telafi.test');
    await joined(u.id, '25 days');
    await used(u.id, '20 days', LIMITS.free.questionsPerMonth);
    await used(u.id, '20 days', 1, 'pdf');
    expect((await upload(u.token)).json.error).toBe('quota_questions');
    await joined(u.id, '1 month 10 days');
    expect(await usage(u.token)).toMatchObject({ questions: 0, pdfs: 0 });
    expect((await upload(u.token)).status).toBe(201);
    // Hak yenilendiği için PDF isteği kotaya değil boş deftere takılır.
    const pdf = { topicIds: ['tyt-matematik-problemler'], answerKey: true, workSpace: false };
    expect((await call('POST', '/v1/pdfs', { token: u.token, json: pdf })).json.error).toBe('bad_request');
    await used(u.id, '1 minute', 1, 'pdf');
    expect((await call('POST', '/v1/pdfs', { token: u.token, json: pdf })).json.error).toBe('quota_pdf');
  });

  it('Plus alındığı an yeni dönem başlar; harcanan ücretsiz hak Plus’tan düşmez', async () => {
    const u = await ready('donem-plus@telafi.test');
    await joined(u.id, '10 days');
    await used(u.id, '3 hours', LIMITS.free.questionsPerMonth);
    await subscribe(u.id, '-2 hours', '30 days');
    expect(await usage(u.token)).toMatchObject({ questions: 0, resetsOn: await day("t - interval '2 hours' + interval '1 month'") });
    await used(u.id, '1 hour', 4);
    expect(await usage(u.token)).toMatchObject({ questions: 4 });
  });

  it('yıllık Plus’ta da hak alındığı güne göre her ay yenilenir', async () => {
    const u = await ready('donem-yillik@telafi.test');
    await subscribe(u.id, '-1 month -10 days', '320 days', { product: PRODUCTS.yearly });
    await used(u.id, '20 days', 7);
    await used(u.id, '2 days', 3);
    expect(await usage(u.token)).toMatchObject({ questions: 3 });
  });

  it('Plus bitince ya da iade edilince ücretsiz hak o andan başlar', async () => {
    for (const [name, ends, revoked] of [['biten', '-5 days', undefined], ['iade', '10 days', '-5 days']] as const) {
      const u = await ready(`donem-${name}@telafi.test`);
      await joined(u.id, '20 days');
      await subscribe(u.id, '-15 days', ends, { revoked });
      await used(u.id, '6 days', 90);
      await used(u.id, '4 days', 2);
      expect(await usage(u.token), name).toMatchObject({ questionLimit: 20, questions: 2, resetsOn: await day("t - interval '5 days' + interval '1 month'") });
    }
  });
});
