import type { JWSTransactionDecodedPayload } from '@apple/app-store-server-library';
import { localDay, PRODUCTS } from '@telafi/shared';
import type { PoolClient } from 'pg';
import { one, rows, tx } from './db.ts';
import { env } from './env.ts';
import { log } from './log.ts';
import { sendMail, summaryMail } from './mail.ts';

/** Sayılan Apple bildirimleri; `money` tutarın kasaya girdiğini ya da çıktığını söyler. */
const EVENTS: Record<string, { event: SaleEvent; money: 1 | 0 | -1 }> = {
  SUBSCRIBED: { event: 'new', money: 1 },
  DID_RENEW: { event: 'renewed', money: 1 },
  'DID_CHANGE_RENEWAL_STATUS/AUTO_RENEW_DISABLED': { event: 'off', money: 0 },
  'DID_CHANGE_RENEWAL_STATUS/AUTO_RENEW_ENABLED': { event: 'on', money: 0 },
  DID_FAIL_TO_RENEW: { event: 'failed', money: 0 },
  EXPIRED: { event: 'ended', money: 0 },
  REFUND: { event: 'refund', money: -1 },
  REFUND_REVERSED: { event: 'unrefund', money: 1 },
};
export type SaleEvent = 'new' | 'renewed' | 'off' | 'on' | 'failed' | 'ended' | 'refund' | 'unrefund';

/** Yalnızca Türkiye'de satıldığı için tek para birimi vardır; başkası gelirse sayılır ama toplama girmez. */
export async function countSale(c: PoolClient, type: string, subtype: string | undefined, t: JWSTransactionDecodedPayload) {
  const e = EVENTS[type] ?? EVENTS[`${type}/${subtype}`];
  if (!e || t.environment !== 'Production') return;
  const known = t.currency === 'TRY' && t.price !== undefined;
  if (e.money && !known) log('error', 'sale_without_price', { type });
  const share = e.event === 'refund' || e.event === 'unrefund' ? (t.revocationPercentage ?? 100_000) / 100_000 : 1;
  const paid = known ? e.money * Math.round(t.price! * share) : 0;
  await c.query(
    `insert into store_days (day, event, product_id, n, paid) values ((now() at time zone 'Europe/Istanbul')::date, $1, $2, 1, $3)
     on conflict (day, event, product_id) do update set n = store_days.n + 1, paid = store_days.paid + excluded.paid`,
    [e.event, t.productId, paid]);
}

export type Summary = { day: string; events: Partial<Record<SaleEvent, number>>; paid: number; monthPaid: number; active: { monthly: number; yearly: number; renewing: number } };

async function summaryOf(c: PoolClient, day: string): Promise<Summary> {
  const events = await rows<{ event: SaleEvent; n: number; paid: number }>(c,
    'select event, sum(n)::int as n, sum(paid)::float8 as paid from store_days where day = $1 group by event', [day]);
  const month = await one<{ paid: number }>(c,
    "select coalesce(sum(paid), 0)::float8 as paid from store_days where day between date_trunc('month', $1::date)::date and $1::date", [day]);
  const active = await one<{ monthly: number; yearly: number; renewing: number }>(c,
    `select count(*) filter (where product_id <> $1)::int as monthly, count(*) filter (where product_id = $1)::int as yearly, count(*) filter (where auto_renew)::int as renewing
     from subscriptions where environment = 'Production' and revoked_at is null and expires_at > now()`, [PRODUCTS.yearly]);
  return {
    day, events: Object.fromEntries(events.map((e) => [e.event, e.n])),
    paid: events.reduce((sum, e) => sum + e.paid, 0) / 1000, monthPaid: month!.paid / 1000, active: active!,
  };
}

/** Dünün özeti. Gün içinde birkaç kez denenir; sunucu sabah kapalıysa ya da mail gidemediyse sonraki deneme gönderir. */
export async function summaryJob(now = new Date()) {
  const to = env.REPORT_EMAIL;
  if (!to) return;
  const day = localDay(new Date(now.getTime() - 86_400_000), 'Europe/Istanbul');
  await tx(async (c) => {
    const fresh = await c.query('insert into summary_mails (day) values ($1) on conflict do nothing', [day]);
    if (!fresh.rowCount) return;
    await sendMail(summaryMail(to, await summaryOf(c, day)));
    log('info', 'summary_sent', { day });
  });
}
