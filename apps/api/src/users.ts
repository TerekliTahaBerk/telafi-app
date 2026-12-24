import { AI_CONSENT_VERSION, GUARDIAN_VERSION, LIMITS, type Me, PRODUCTS } from '@telafi/shared';
import { access } from './access.ts';
import { hash, newToken } from './crypto.ts';
import { type Db, lockUser, one, pool, tx } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { limit } from './limit.ts';
import { log } from './log.ts';
import { guardianMail, sendMail } from './mail.ts';
import { enqueue } from './queue.ts';
import { storage, userPrefix } from './storage.ts';

/** Aylık haklar Türkiye saatine göre ayın birinde yenilenir. */
export const MONTH_START = "(date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')";

/**
 * 1.0.0 ve 1.0.1 Plus'ı ayda 500 soru diye satıyor. `until` gününden önce başlayan dönem, bitene kadar 500'de kalır.
 * null: 300 soruluk sürüm daha mağazada değil, herkes 500 alır. Ne zaman ve nasıl konacağı docs/DURUM.md içinde.
 */
export const oldPlus: { questionsPerMonth: number; until: Date | null } = { questionsPerMonth: 500, until: null };
export const plusQuestions = (periodStart: Date) =>
  !oldPlus.until || periodStart < oldPlus.until ? oldPlus.questionsPerMonth : LIMITS.plus.questionsPerMonth;

export async function plan(db: Db, userId: string) {
  const s = await one<{ expires_at: Date; auto_renew: boolean; started: Date }>(db, `select expires_at, auto_renew,
      expires_at - case when product_id = $2 then interval '1 year' else interval '1 month' end as started
    from subscriptions where user_id = $1 and revoked_at is null and expires_at > now() order by expires_at desc limit 1`, [userId, PRODUCTS.yearly]);
  return {
    plan: s ? ('plus' as const) : ('free' as const), questions: s ? plusQuestions(s.started) : LIMITS.free.questionsPerMonth,
    until: s?.expires_at ?? null, autoRenew: Boolean(s?.auto_renew),
  };
}

export async function me(db: Db, userId: string): Promise<Me> {
  const u = await one(db, 'select * from users where id = $1', [userId]);
  if (!u) throw new ApiFail('unauthorized');
  const [a, p, usage] = [await access(db, userId), await plan(db, userId), await one(db, `
    select count(*) filter (where kind = 'question')::int as q, count(*) filter (where kind = 'pdf')::int as p,
      to_char(date_trunc('month', now() at time zone 'Europe/Istanbul') + interval '1 month', 'YYYY-MM-DD') as resets
    from usage_events where user_id = $1 and at >= ${MONTH_START}`, [userId])];
  return {
    id: u.id, email: u.email, exam: u.exam, track: u.track, birthYear: u.birth_year,
    isMinor: a.minor, guardian: a.guardian, aiConsent: a.aiConsent,
    plan: p.plan, planUntil: p.until?.toISOString() ?? null, planAutoRenew: p.autoRenew, appAccountToken: u.app_account_token,
    usage: { questions: usage!.q, questionLimit: p.questions, pdfs: usage!.p, pdfLimit: LIMITS[p.plan].pdfPerMonth, resetsOn: usage!.resets },
  };
}

export async function requestGuardian(userId: string, email: string) {
  const u = await one<{ email: string }>(pool, 'select email from users where id = $1', [userId]);
  if (!u) throw new ApiFail('unauthorized');
  if (u.email === email) throw new ApiFail('guardian_same_email');
  const a = await access(pool, userId);
  if (a.guardian.status === 'not_needed' || a.guardian.status === 'approved') throw new ApiFail('not_editable');
  // Hem hesabı hem karşı adresi koru: kimse başkasının kutusunu onay mailiyle dolduramasın.
  await limit(`guardian:${userId}`, 5, 86400);
  await limit(`guardian-to:${hash('rate', email)}`, 5, 86400);
  const token = newToken();
  const id = await tx(async (c) => {
    await lockUser(c, userId);
    const r = await one(c, 'insert into guardian_consents (user_id, guardian_email, token_hash, text_version) values ($1,$2,$3,$4) returning id', [userId, email, hash('guardian', token), GUARDIAN_VERSION]);
    return r!.id as string;
  });
  try {
    await sendMail(guardianMail(email, u.email, `${env.PUBLIC_URL}/veli/${token}`));
  } catch (e) {
    await pool.query('delete from guardian_consents where id = $1', [id]);
    throw e;
  }
}

export async function setAiConsent(userId: string, granted: boolean) {
  await tx(async (c) => {
    await lockUser(c, userId);
    if (granted) await c.query('insert into ai_consents (user_id, text_version) values ($1,$2) on conflict (user_id) where revoked_at is null do nothing', [userId, AI_CONSENT_VERSION]);
    else await c.query('update ai_consents set revoked_at = now() where user_id = $1 and revoked_at is null', [userId]);
  });
}

/** Satırlar hemen, dosyalar kuyrukta (tekrar denemeli) silinir. Kuyruk yoksa dosyalar burada silinir. */
export async function deleteAccount(userId: string) {
  await pool.query('delete from users where id = $1', [userId]);
  const prefix = userPrefix(userId);
  try {
    await enqueue('purge-files', { prefix });
  } catch (e) {
    log('error', 'purge_enqueue', { message: (e as Error).message });
    await storage.removePrefix(prefix);
  }
  log('info', 'account_deleted');
}
