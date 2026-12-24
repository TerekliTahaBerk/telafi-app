import { PRODUCTS } from '@telafi/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/env.ts';
import { setTransport } from '../src/mail.ts';
import { summaryJob } from '../src/summary.ts';
import { mails, pool, signIn } from './helpers.ts';

const TO = 'ozet@telafi.test';
const at = (iso: string) => new Date(`${iso}+03:00`);
const add = (day: string, event: string, n: number, paid = 0, product: string = PRODUCTS.monthly) =>
  pool.query('insert into store_days (day, event, product_id, n, paid) values ($1,$2,$3,$4,$5)', [day, event, product, n, paid]);
const sent = () => mails.filter((m) => m.to === TO);

beforeEach(async () => {
  env.REPORT_EMAIL = TO;
  mails.length = 0;
  await pool.query('truncate store_days, summary_mails, subscriptions');
});

describe('günlük abonelik özeti', () => {
  it('dünü, ayın toplamını ve süren abonelikleri yazar; TestFlight aboneliği sayılmaz', async () => {
    await add('2027-01-05', 'new', 1, 119990);
    await add('2027-01-06', 'new', 2, 239980);
    await add('2027-01-06', 'renewed', 1, 719990, PRODUCTS.yearly);
    await add('2027-01-06', 'off', 1);
    await add('2027-01-07', 'new', 9, 9 * 119990);
    await add('2026-12-31', 'new', 9, 9 * 119990);
    const u = await signIn('abone@telafi.test');
    mails.length = 0;
    const sub = (product: string, where: string, days: number, renew = true, revoked: string | null = null) =>
      pool.query("insert into subscriptions values (gen_random_uuid(),$1,$2,$3, now() + $4 * interval '1 day', $5, $6, now())", [u.id, product, where, days, revoked, renew]);
    await sub(PRODUCTS.monthly, 'Production', 10);
    await sub(PRODUCTS.monthly, 'Production', 10, false);
    await sub(PRODUCTS.yearly, 'Production', 300);
    await sub(PRODUCTS.monthly, 'Production', -1);
    await sub(PRODUCTS.monthly, 'Production', 10, true, '2027-01-01');
    await sub(PRODUCTS.monthly, 'Sandbox', 10);

    await summaryJob(at('2027-01-07T09:00:00'));
    expect(sent()).toHaveLength(1);
    const { subject, text, html } = sent()[0]!;
    expect(subject).toBe('6 Ocak: 2 yeni abone, 959,97 TL');
    for (const line of [
      '6 Ocak Çarşamba günü ödenen 959,97 TL. Eline geçecek olan yaklaşık 546 TL.',
      'Yeni abone: 2', 'Yenilenen: 1', 'Yenilemeyi kapatan: 1',
      'Şu an Plus kullanan: 3', 'Aylık: 2', 'Yıllık: 1', 'Yenilemesi açık: 2',
      'Ocak ayında ödenen: 1.079,96 TL', 'Ocak ayında eline geçecek: yaklaşık 614 TL',
    ]) expect(text.split('\n')).toContain(line);
    expect(text).not.toMatch(/iade:/i);
    expect(html).toContain('1.079,96 TL');
    expect(text + html).not.toContain('abone@telafi.test');
  });
  it('olay olmayan gün de mail gelir ve bunu açıkça söyler', async () => {
    await summaryJob(at('2027-01-07T09:00:00'));
    expect(sent()[0]!.subject).toBe('6 Ocak: yeni abone yok');
    expect(sent()[0]!.text).toContain('6 Ocak Çarşamba günü ödeme olmadı.');
  });
  it('iade günün tutarından düşülür', async () => {
    await add('2027-01-06', 'refund', 1, -119990);
    await summaryJob(at('2027-01-07T09:00:00'));
    expect(sent()[0]!.subject).toBe('6 Ocak: yeni abone yok, -119,99 TL');
    expect(sent()[0]!.text.split('\n')).toContain('İade: 1');
    expect(sent()[0]!.text).toContain('6 Ocak Çarşamba günü iadeler ödemelerden 119,99 TL fazla.');
  });
  it('gün Türkiye saatine göre döner, her gün için tek mail gider', async () => {
    await summaryJob(at('2027-01-07T09:00:00'));
    await summaryJob(at('2027-01-07T23:59:00'));
    await summaryJob(at('2027-01-08T00:01:00'));
    expect(sent().map((m) => m.subject.split(':')[0])).toEqual(['6 Ocak', '7 Ocak']);
  });
  it('mail gidemezse gün gönderilmiş sayılmaz, sonraki denemede gider', async () => {
    setTransport(async () => { throw new Error('kapalı'); });
    await expect(summaryJob(at('2027-01-07T09:00:00'))).rejects.toThrow();
    setTransport(async (m) => { mails.push(m); });
    await summaryJob(at('2027-01-07T09:30:00'));
    expect(sent()).toHaveLength(1);
  });
  it('adres tanımlı değilse hiçbir şey göndermez', async () => {
    env.REPORT_EMAIL = undefined;
    await summaryJob(at('2027-01-07T09:00:00'));
    expect(mails).toHaveLength(0);
    expect((await pool.query('select 1 from summary_mails')).rowCount).toBe(0);
  });
});
