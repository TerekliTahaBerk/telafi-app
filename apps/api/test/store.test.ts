import { execFileSync } from 'node:child_process';
import { createPrivateKey, createSign, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PRODUCTS } from '@telafi/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { keyState, pemKey } from '../src/crypto.ts';
import { env } from '../src/env.ts';
import { setAppleRoots } from '../src/store.ts';
import { oldPlus, plusQuestions } from '../src/users.ts';
import { call, jobs, pool, ready } from './helpers.ts';

/** Apple'ınkiyle aynı yapıda bir sertifika zinciri: imza denetimi gerçekten çalışsın diye. */
const dir = mkdtempSync(join(tmpdir(), 'telafi-apple-'));
const ssl = (...args: string[]) => execFileSync('openssl', args, { cwd: dir, stdio: 'pipe' });
const chains: Record<string, { x5c: string[]; key: string }> = {};
function makeChain(name: string) {
  const f = (s: string) => `${name}-${s}`;
  writeFileSync(join(dir, 'ca.ext'), 'basicConstraints=critical,CA:TRUE\nkeyUsage=keyCertSign,cRLSign\n1.2.840.113635.100.6.2.1=ASN1:NULL\n');
  writeFileSync(join(dir, 'leaf.ext'), 'basicConstraints=critical,CA:FALSE\n1.2.840.113635.100.6.11.1=ASN1:NULL\n');
  for (const k of ['root', 'mid', 'leaf']) ssl('ecparam', '-name', 'prime256v1', '-genkey', '-noout', '-out', f(`${k}.key`));
  ssl('req', '-x509', '-new', '-key', f('root.key'), '-subj', `/CN=${name} root`, '-days', '30', '-out', f('root.pem'));
  for (const [k, by, ext] of [['mid', 'root', 'ca.ext'], ['leaf', 'mid', 'leaf.ext']] as const) {
    ssl('req', '-new', '-key', f(`${k}.key`), '-subj', `/CN=${name} ${k}`, '-out', f(`${k}.csr`));
    ssl('x509', '-req', '-in', f(`${k}.csr`), '-CA', f(`${by}.pem`), '-CAkey', f(`${by}.key`), '-CAcreateserial', '-days', '30', '-extfile', ext, '-out', f(`${k}.pem`));
  }
  const der = (k: string) => { ssl('x509', '-in', f(`${k}.pem`), '-outform', 'der', '-out', f(`${k}.der`)); return readFileSync(join(dir, f(`${k}.der`))); };
  chains[name] = { x5c: ['leaf', 'mid', 'root'].map((k) => der(k).toString('base64')), key: readFileSync(join(dir, f('leaf.key')), 'utf8') };
  return der('root');
}
let roots: Parameters<typeof setAppleRoots>[0] = [];
beforeAll(() => { roots = [makeChain('apple')]; setAppleRoots(roots); makeChain('sahte'); });
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
function sign(payload: object, chain = 'apple') {
  const { x5c, key } = chains[chain]!;
  const head = `${b64({ alg: 'ES256', x5c })}.${b64(payload)}`;
  return `${head}.${createSign('SHA256').update(head).sign({ key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const DAY = 86400e3;
const transaction = (token: string | undefined, over: object = {}) => ({
  transactionId: '1', originalTransactionId: randomUUID(), bundleId: 'com.digiones.telafi', productId: PRODUCTS.monthly, type: 'Auto-Renewable Subscription',
  environment: 'Sandbox', appAccountToken: token, purchaseDate: Date.now(), expiresDate: Date.now() + 30 * DAY, signedDate: Date.now(), ...over,
});
const buy = (token: string, jws: string) => call('POST', '/v1/purchases', { token, json: { jws } });
const me = async (token: string) => (await call('GET', '/v1/me', { token })).json;
const notify = (type: string, t: object, renewal?: object, uuid = randomUUID(), chain = 'apple') => call('POST', '/apple/bildirim', {
  json: { signedPayload: sign({ notificationType: type, notificationUUID: uuid, version: '2.0', signedDate: Date.now(),
    data: { bundleId: 'com.digiones.telafi', environment: 'Sandbox', signedTransactionInfo: sign(t), ...(renewal ? { signedRenewalInfo: sign(renewal) } : {}) } }, chain) },
});

describe('satın alma', () => {
  it('Apple imzası doğruysa Plus açılır', async () => {
    const u = await ready('plus@telafi.test');
    const { appAccountToken } = await me(u.token);
    const r = await buy(u.token, sign(transaction(appAccountToken)));
    expect(r.json).toMatchObject({ plan: 'plus', planAutoRenew: true, usage: { questionLimit: plusQuestions(new Date()), pdfLimit: 100 } });
  });
  it('dönem hangi soru hakkıyla satıldıysa bitene kadar onda kalır: 500, 300, 200', async () => {
    const limit = async (name: string, over: object) => {
      const u = await ready(`${name}@telafi.test`);
      return (await buy(u.token, sign(transaction((await me(u.token)).appAccountToken, over)))).json.usage.questionLimit;
    };
    const ago = (days: number, length: number) => ({ purchaseDate: Date.now() - days * DAY, expiresDate: Date.now() + (length - days) * DAY });
    const yearly = { productId: PRODUCTS.yearly };
    const before = oldPlus.map((o) => o.until);
    try {
      oldPlus[0]!.until = new Date(Date.now() - 20 * DAY);
      oldPlus[1]!.until = null;
      expect(await limit('300-gunu-konmadi', ago(0, 30))).toBe(300);
      oldPlus[1]!.until = new Date(Date.now() - 5 * DAY);
      expect(await limit('aylik-500', ago(25, 30))).toBe(500);
      expect(await limit('yillik-500', { ...yearly, ...ago(65, 365) })).toBe(500);
      expect(await limit('aylik-300', ago(10, 30))).toBe(300);
      expect(await limit('aylik-200', ago(1, 30))).toBe(200);
      expect(await limit('yillik-200', { ...yearly, ...ago(1, 365) })).toBe(200);
    } finally {
      before.forEach((until, n) => { oldPlus[n]!.until = until; });
    }
  });
  it('hak dönemi Apple’ın bildirdiği alım anından sayılır, yenilenince yeni dönem başlar', async () => {
    const u = await ready('donem-alim@telafi.test');
    const t = transaction((await me(u.token)).appAccountToken, { purchaseDate: Date.now() - 12 * DAY, expiresDate: Date.now() + 18 * DAY });
    const add = (ago: string, n: number) => pool.query("insert into usage_events (user_id, kind, ref, at) select $1, 'question', gen_random_uuid(), now() - $2::interval from generate_series(1, $3::int)", [u.id, ago, n]);
    await add('13 days', 5);
    await add('2 days', 8);
    expect((await buy(u.token, sign(t))).json.usage.questions).toBe(8);
    await notify('DID_RENEW', { ...t, purchaseDate: Date.now() - DAY, expiresDate: Date.now() + 29 * DAY, signedDate: Date.now() + 1000 });
    expect((await me(u.token)).usage.questions).toBe(0);
  });
  it('imza, uygulama, ürün ya da ortam yanlışsa açılmaz', async () => {
    const u = await ready('sahte@telafi.test');
    const { appAccountToken: a } = await me(u.token);
    const good = sign(transaction(a));
    const [h, , s] = good.split('.');
    const forged = [
      sign(transaction(a), 'sahte'),
      `${h}.${b64(transaction(a, { expiresDate: Date.now() + 9999 * DAY }))}.${s}`,
      sign(transaction(a, { bundleId: 'com.baska.uygulama' })),
      sign(transaction(a, { productId: 'com.digiones.baska' })),
      sign(transaction(a, { environment: 'LocalTesting' })),
      sign(transaction(a, { environment: 'Production' })),
      sign(transaction(a, { expiresDate: undefined })),
      'x'.repeat(200),
    ];
    for (const jws of forged) expect((await buy(u.token, jws)).json.error).toBe('purchase_invalid');
    expect((await me(u.token)).plan).toBe('free');
  });
  it('aynı abonelik ikinci hesabı açmaz; ilk hesap silinince açar', async () => {
    const [a, b] = [await ready('ilk@telafi.test'), await ready('ikinci@telafi.test')];
    const jws = sign(transaction((await me(a.token)).appAccountToken));
    expect((await buy(b.token, jws)).json.error).toBe('purchase_other_account');
    await buy(a.token, jws);
    expect((await buy(b.token, jws)).json.error).toBe('purchase_other_account');
    await call('DELETE', '/v1/me', { token: a.token });
    expect((await buy(b.token, jws)).json.plan).toBe('plus');
  });
  it('mağazadan gelen gerçek satın alma ve yenileme bildirimi, uygulama numarası tanımlıyken işlenir', async () => {
    const before = env.APPLE_APP_ID;
    env.APPLE_APP_ID = 6850419592;
    try {
      const u = await ready('gercek@telafi.test');
      const t = transaction((await me(u.token)).appAccountToken, { environment: 'Production', signedDate: Date.now() - 1000 });
      expect((await buy(u.token, sign(t))).json).toMatchObject({ plan: 'plus', usage: { questionLimit: plusQuestions(new Date()) } });
      const send = (appAppleId: number) => call('POST', '/apple/bildirim', { json: { signedPayload: sign({
        notificationType: 'DID_CHANGE_RENEWAL_STATUS', notificationUUID: randomUUID(), version: '2.0', signedDate: Date.now(),
        data: { bundleId: 'com.digiones.telafi', appAppleId, environment: 'Production', signedTransactionInfo: sign({ ...t, signedDate: Date.now() }),
          signedRenewalInfo: sign({ environment: 'Production', autoRenewStatus: 0, signedDate: Date.now() }) } }) } });
      expect((await send(1)).status).not.toBe(200);
      expect(await me(u.token)).toMatchObject({ plan: 'plus', planAutoRenew: true });
      expect((await send(6850419592)).status).toBe(200);
      expect(await me(u.token)).toMatchObject({ plan: 'plus', planAutoRenew: false });
    } finally {
      env.APPLE_APP_ID = before;
      setAppleRoots(roots);
    }
  });
  it('süresi geçmiş abonelik ücretsize döner, defter durur', async () => {
    const u = await ready('biten@telafi.test');
    const r = await buy(u.token, sign(transaction((await me(u.token)).appAccountToken, { expiresDate: Date.now() - DAY })));
    expect(r.json).toMatchObject({ plan: 'free', planUntil: null });
  });
});

describe('App Store bildirimleri', () => {
  it('yenileme, iptal, ek süre ve iade işlenir; eski ve tekrar gelen bildirim sonucu bozmaz', async () => {
    const u = await ready('bildirim@telafi.test');
    const t = transaction((await me(u.token)).appAccountToken, { signedDate: Date.now() - 1000 });
    expect((await notify('SUBSCRIBED', t, { originalTransactionId: t.originalTransactionId, environment: 'Sandbox', autoRenewStatus: 1, signedDate: t.signedDate })).status).toBe(200);
    expect(await me(u.token)).toMatchObject({ plan: 'plus', planAutoRenew: true });

    await notify('DID_CHANGE_RENEWAL_STATUS', { ...t, signedDate: Date.now() }, { environment: 'Sandbox', autoRenewStatus: 0, signedDate: Date.now() });
    expect(await me(u.token)).toMatchObject({ plan: 'plus', planAutoRenew: false });

    // Geç gelen eski bildirim iptali geri almaz.
    await notify('DID_RENEW', { ...t, signedDate: t.signedDate - DAY }, { environment: 'Sandbox', autoRenewStatus: 1, signedDate: t.signedDate - DAY });
    expect((await me(u.token)).planAutoRenew).toBe(false);

    await notify('DID_FAIL_TO_RENEW', { ...t, expiresDate: Date.now() - DAY, signedDate: Date.now() + 10 }, { environment: 'Sandbox', autoRenewStatus: 1, gracePeriodExpiresDate: Date.now() + 5 * DAY, signedDate: Date.now() + 10 });
    expect((await me(u.token)).plan).toBe('plus');

    const uuid = randomUUID();
    const refund = { ...t, revocationDate: Date.now(), signedDate: Date.now() + 20 };
    await Promise.all([notify('REFUND', refund, undefined, uuid), notify('REFUND', refund, undefined, uuid)]);
    expect((await me(u.token)).plan).toBe('free');
    expect((await pool.query('select 1 from store_notifications where uuid = $1', [uuid])).rowCount).toBe(1);
  });
  it('eski bir dönemin iadesi süren aboneliği kapatmaz', async () => {
    const u = await ready('eski-iade@telafi.test');
    const now = transaction((await me(u.token)).appAccountToken, { transactionId: '2' });
    await buy(u.token, sign(now));
    const old = { ...now, transactionId: '1', purchaseDate: Date.now() - 40 * DAY, expiresDate: Date.now() - 10 * DAY, signedDate: Date.now() + 1000 };
    await notify('REFUND', { ...old, revocationDate: Date.now() });
    await notify('REFUND_REVERSED', { ...old, signedDate: Date.now() + 2000 });
    expect((await me(u.token)).plan).toBe('plus');
  });
  it('gerçek satışlar günlük sayaca bir kez, tutarıyla yazılır; TestFlight yazılmaz', async () => {
    const before = env.APPLE_APP_ID;
    env.APPLE_APP_ID = 6850419592;
    await pool.query('truncate store_days');
    try {
      const u = await ready('sayac@telafi.test');
      const t = transaction((await me(u.token)).appAccountToken, { environment: 'Production', price: 119990, currency: 'TRY' });
      const send = (notificationType: string, over: object = {}, subtype?: string, uuid = randomUUID()) => call('POST', '/apple/bildirim', { json: { signedPayload: sign({
        notificationType, subtype, notificationUUID: uuid, version: '2.0', signedDate: Date.now(),
        data: { bundleId: 'com.digiones.telafi', appAppleId: 6850419592, environment: 'Production', signedTransactionInfo: sign({ ...t, ...over }) } }) } });
      const uuid = randomUUID();
      await Promise.all([send('SUBSCRIBED', {}, 'INITIAL_BUY', uuid), send('SUBSCRIBED', {}, 'INITIAL_BUY', uuid)]);
      await send('DID_RENEW');
      await send('DID_RENEW');
      await send('DID_CHANGE_RENEWAL_STATUS', {}, 'AUTO_RENEW_DISABLED');
      await send('REFUND', { revocationDate: Date.now(), revocationPercentage: 25000 });
      await send('PRICE_INCREASE', {}, 'PENDING');
      // Hesabını silen ama Apple'da aboneliği süren kişinin ödemesi de gelirdir.
      await send('DID_RENEW', { originalTransactionId: randomUUID(), appAccountToken: randomUUID(), productId: PRODUCTS.yearly, price: 719990 });
      await notify('SUBSCRIBED', transaction(undefined, { price: 119990, currency: 'TRY' }));
      const { rows } = await pool.query("select event, product_id, n, paid::int from store_days where day = (now() at time zone 'Europe/Istanbul')::date order by event, product_id");
      expect(rows).toEqual([
        { event: 'new', product_id: PRODUCTS.monthly, n: 1, paid: 119990 },
        { event: 'off', product_id: PRODUCTS.monthly, n: 1, paid: 0 },
        { event: 'refund', product_id: PRODUCTS.monthly, n: 1, paid: -29998 },
        { event: 'renewed', product_id: PRODUCTS.monthly, n: 2, paid: 239980 },
        { event: 'renewed', product_id: PRODUCTS.yearly, n: 1, paid: 719990 },
      ]);
    } finally {
      env.APPLE_APP_ID = before;
      setAppleRoots(roots);
    }
  });
  it('Apple anahtarı tek satır, başlıksız ya da çok satırlı girilince de okunur', () => {
    const pem = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
    const oneLine = pem.trim().replaceAll('\n', '\\n');
    const noHeader = oneLine.replace(/-----[A-Z ]+-----/g, '');
    for (const v of [pem, oneLine, noHeader, noHeader.replaceAll('\\n', '')]) expect(createPrivateKey(pemKey(v)).export({ type: 'pkcs8', format: 'pem' })).toBe(pem);
    expect([keyState(undefined), keyState(noHeader), keyState(noHeader.slice(0, 60))]).toEqual(['missing', 'ready', 'invalid']);
  });
  it('doğrulanan bildirim olduğu gibi RevenueCat kuyruğuna girer; sahte olan ve adres boşken gelen girmez', async () => {
    const queued = () => jobs.filter((j) => j.name === 'revenuecat');
    const body = (chain = 'apple') => ({ signedPayload: sign({ notificationType: 'TEST', notificationUUID: randomUUID(), version: '2.0', signedDate: Date.now(),
      data: { bundleId: 'com.digiones.telafi', environment: 'Sandbox' } }, chain) });
    jobs.length = 0;
    try {
      expect((await call('POST', '/apple/bildirim', { json: body() })).status).toBe(200);
      expect(queued()).toEqual([]);
      env.REVENUECAT_APPLE_URL = 'https://revenuecat.test/apple/abc';
      const json = body();
      expect((await call('POST', '/apple/bildirim', { json })).status).toBe(200);
      expect((await call('POST', '/apple/bildirim', { json: body('sahte') })).status).not.toBe(200);
      expect(queued()).toEqual([{ name: 'revenuecat', data: json }]);
    } finally {
      env.REVENUECAT_APPLE_URL = undefined;
    }
  });
  it('sahte bildirim reddedilir', async () => {
    const u = await ready('sahte-bildirim@telafi.test');
    const r = await notify('SUBSCRIBED', transaction((await me(u.token)).appAccountToken), undefined, randomUUID(), 'sahte');
    expect(r.json.error).toBe('purchase_invalid');
    expect((await me(u.token)).plan).toBe('free');
  });
});
