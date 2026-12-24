import { readFileSync } from 'node:fs';
import {
  AppStoreServerAPIClient, AutoRenewStatus, Environment, type JWSRenewalInfoDecodedPayload, type JWSTransactionDecodedPayload,
  SignedDataVerifier, VerificationException, VerificationStatus,
} from '@apple/app-store-server-library';
import { PRODUCTS } from '@telafi/shared';
import type { PoolClient } from 'pg';
import { pemKey } from './crypto.ts';
import { one, pool, tx } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { log } from './log.ts';
import { reportCaught } from './problems.ts';
import { enqueue } from './queue.ts';
import { countSale } from './summary.ts';

const cert = (name: string) => readFileSync(new URL(`../certs/${name}.cer`, import.meta.url));
let roots = [cert('AppleRootCA-G2'), cert('AppleRootCA-G3')];
let online = true;
/** Testler kendi ürettikleri kök sertifikayla imza doğrulamasını dener. */
export const setAppleRoots = (r: typeof roots) => { roots = r; online = false; verifiers.clear(); };

const verifiers = new Map<Environment, SignedDataVerifier>();
function verifierFor(e: Environment) {
  if (e === Environment.XCODE ? !env.ALLOW_XCODE_IAP : e !== Environment.PRODUCTION && e !== Environment.SANDBOX) return;
  // App Review ve TestFlight, üretim sunucusuna karşı da Sandbox işlemi gönderir; bu yüzden ikisi de kabul edilir.
  if (e === Environment.PRODUCTION && !env.APPLE_APP_ID) return void log('error', 'apple_app_id_missing');
  let v = verifiers.get(e);
  if (!v) verifiers.set(e, (v = new SignedDataVerifier(roots, online, e, env.APPLE_BUNDLE_ID, env.APPLE_APP_ID)));
  return v;
}

/** Yalnızca hangi doğrulayıcının seçileceğini söyler; bu okumaya güvenilmez. */
function claimedEnvironment(jws: string): Environment | undefined {
  try {
    const p = JSON.parse(Buffer.from(jws.split('.')[1] ?? '', 'base64url').toString());
    return p.environment ?? p.data?.environment;
  } catch {
    return undefined;
  }
}

async function verified<T>(jws: string, decode: (v: SignedDataVerifier) => Promise<T>): Promise<T> {
  const e = claimedEnvironment(jws);
  const v = e && verifierFor(e);
  if (!v) throw new ApiFail('purchase_invalid');
  try {
    return await decode(v);
  } catch (err) {
    const status = err instanceof VerificationException ? err.status : undefined;
    log('warn', 'apple_verify', { status, environment: e });
    await reportCaught('apple', `Satın alma doğrulanamadı (${status === undefined ? 'bilinmiyor' : VerificationStatus[status]})`, { place: e });
    // Apple'ın iptal listesine ulaşılamadıysa imza yanlış demek değil; istemci ve Apple yeniden dener.
    throw new ApiFail(status === VerificationStatus.RETRYABLE_VERIFICATION_FAILURE ? 'server' : 'purchase_invalid');
  }
}

const isPlus = (id: string | undefined) => (Object.values(PRODUCTS) as string[]).includes(id ?? '');

/**
 * Daha yeni imzalı bilgi gelmeden kayıt geriye alınmaz: bildirimler sırasız gelebilir.
 * Bitmiş bir dönemin iadesi de yeni imzayla gelir; süren dönemi kısaltmaz.
 */
async function save(c: PoolClient, userId: string, t: JWSTransactionDecodedPayload, r?: JWSRenewalInfoDecodedPayload) {
  const expires = Math.max(t.expiresDate ?? 0, r?.gracePeriodExpiresDate ?? 0);
  const signed = Math.max(t.signedDate ?? 0, r?.signedDate ?? 0);
  await c.query(
    `insert into subscriptions (original_transaction_id, user_id, product_id, environment, expires_at, revoked_at, auto_renew, signed_at, started_at)
     values ($1,$2,$3,$4,$5,$6,coalesce($7, true),$8,$9)
     on conflict (original_transaction_id) do update set user_id = excluded.user_id, product_id = excluded.product_id, environment = excluded.environment,
       expires_at = excluded.expires_at, revoked_at = excluded.revoked_at, auto_renew = coalesce($7, subscriptions.auto_renew), signed_at = excluded.signed_at, started_at = excluded.started_at, updated_at = now()
     where subscriptions.signed_at <= excluded.signed_at and (excluded.expires_at >= subscriptions.expires_at or excluded.expires_at > now())`,
    [t.originalTransactionId, userId, t.productId, t.environment, new Date(expires), t.revocationDate ? new Date(t.revocationDate) : null,
      r ? r.autoRenewStatus === AutoRenewStatus.ON : null, new Date(signed), new Date(t.purchaseDate ?? signed)]);
}

/** Önce kayıtlı abonelik, yoksa satın alırken imzaya giren hesap kimliği. */
const ownerOf = (c: PoolClient, t: JWSTransactionDecodedPayload) => one<{ id: string }>(c, `select id from (
  select user_id as id, 0 as n from subscriptions where original_transaction_id = $1
  union all select id, 1 from users where app_account_token = $2::uuid) x order by n limit 1`, [t.originalTransactionId, t.appAccountToken ?? null]);

const api = new Map<string, AppStoreServerAPIClient>();
/** Anahtar tanımlıysa aboneliğin son halini Apple'dan da sorar. Yoksa imzalı işlem ve bildirimler yeter. */
async function latest(t: JWSTransactionDecodedPayload) {
  const { APPLE_IAP_KEY: key, APPLE_IAP_KEY_ID: keyId, APPLE_ISSUER_ID: issuer } = env;
  const e = t.environment as Environment;
  if (!key || !keyId || !issuer || (e !== Environment.PRODUCTION && e !== Environment.SANDBOX)) return;
  let c = api.get(e);
  if (!c) api.set(e, (c = new AppStoreServerAPIClient(pemKey(key), keyId, issuer, env.APPLE_BUNDLE_ID, e)));
  try {
    const s = await c.getAllSubscriptionStatuses(t.originalTransactionId!);
    const item = s.data?.flatMap((g) => g.lastTransactions ?? []).find((x) => x.originalTransactionId === t.originalTransactionId);
    if (!item?.signedTransactionInfo) return;
    return {
      transaction: await verified(item.signedTransactionInfo, (v) => v.verifyAndDecodeTransaction(item.signedTransactionInfo!)),
      renewal: item.signedRenewalInfo ? await verified(item.signedRenewalInfo, (v) => v.verifyAndDecodeRenewalInfo(item.signedRenewalInfo!)) : undefined,
    };
  } catch (err) {
    log('warn', 'apple_status', { message: (err as Error).name });
    await reportCaught('apple', `Abonelik durumu sorulamadı (${(err as Error).name})`, { place: e });
  }
}

/** Uygulamanın gönderdiği imzalı işlem: satın alma, yenileme ya da geri yükleme. */
export async function addPurchase(userId: string, jws: string) {
  const first = await verified(jws, (v) => v.verifyAndDecodeTransaction(jws));
  if (!first.originalTransactionId || !first.expiresDate || !isPlus(first.productId)) throw new ApiFail('purchase_invalid');
  const now = await latest(first);
  const t = now?.transaction ?? first;
  await tx(async (c) => {
    await c.query('select pg_advisory_xact_lock(hashtextextended($1, 1))', [first.originalTransactionId]);
    // Aynı Apple aboneliği iki Telafi hesabını açamaz. İlk hesap silindiyse abonelik yeni hesaba geçebilir.
    const owner = await ownerOf(c, first);
    if (owner && owner.id !== userId) throw new ApiFail('purchase_other_account');
    await save(c, userId, t, now?.renewal);
  });
}

/** App Store Server Notifications V2. Doğrulanan her bildirim bir kez işlenir. */
export async function storeNotification(signedPayload: string) {
  const n = await verified(signedPayload, (v) => v.verifyAndDecodeNotification(signedPayload));
  const info = n.data?.signedTransactionInfo, renewalInfo = n.data?.signedRenewalInfo;
  const t = info ? await verified(info, (v) => v.verifyAndDecodeTransaction(info)) : undefined;
  const r = renewalInfo ? await verified(renewalInfo, (v) => v.verifyAndDecodeRenewalInfo(renewalInfo)) : undefined;
  await tx(async (c) => {
    const fresh = await c.query('insert into store_notifications (uuid, type, subtype, original_transaction_id) values ($1,$2,$3,$4) on conflict do nothing',
      [n.notificationUUID, n.notificationType ?? '', n.subtype ?? null, t?.originalTransactionId ?? null]);
    if (!fresh.rowCount || !t?.originalTransactionId || !t.expiresDate || !isPlus(t.productId)) return;
    await countSale(c, n.notificationType ?? '', n.subtype, t);
    await c.query('select pg_advisory_xact_lock(hashtextextended($1, 1))', [t.originalTransactionId]);
    const owner = await ownerOf(c, t);
    if (owner) await save(c, owner.id, t, r);
  });
  // Kuyruğa giremezse hata döner, Apple bildirimi yeniden yollar; yukarıdaki işler ikinci kez yapılmaz.
  if (env.REVENUECAT_APPLE_URL) await enqueue('revenuecat', { signedPayload });
  log('info', 'store_notification', { type: n.notificationType, subtype: n.subtype });
}
export const forgetNotifications = () => pool.query("delete from store_notifications where received_at < now() - interval '180 days'");
