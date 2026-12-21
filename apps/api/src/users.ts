import { AI_CONSENT_VERSION, GUARDIAN_VERSION, LIMITS, type Locale, type Me } from '@telafi/shared';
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

export async function plan(db: Db, userId: string) {
  const s = await one(db, `select expires_at, auto_renew from subscriptions
    where user_id = $1 and revoked_at is null and expires_at > now() order by expires_at desc limit 1`, [userId]);
  return { plan: s ? ('plus' as const) : ('free' as const), until: (s?.expires_at as Date | undefined) ?? null, autoRenew: Boolean(s?.auto_renew) };
}

export async function me(db: Db, userId: string): Promise<Me> {
  const u = await one(db, 'select * from users where id = $1', [userId]);
  if (!u) throw new ApiFail('unauthorized');
  const [a, p, usage] = [await access(db, userId), await plan(db, userId), await one(db, `
    select count(*) filter (where kind = 'question')::int as q, count(*) filter (where kind = 'pdf')::int as p,
      to_char(date_trunc('month', now() at time zone 'Europe/Istanbul') + interval '1 month', 'YYYY-MM-DD') as resets
    from usage_events where user_id = $1 and at >= ${MONTH_START}`, [userId])];
  return {
    id: u.id, email: u.email, locale: u.locale, exam: u.exam, track: u.track, birthYear: u.birth_year,
    isMinor: a.minor, guardian: a.guardian, aiConsent: a.aiConsent,
    plan: p.plan, planUntil: p.until?.toISOString() ?? null, planAutoRenew: p.autoRenew, appAccountToken: u.app_account_token,
    usage: { questions: usage!.q, questionLimit: LIMITS[p.plan].questionsPerMonth, pdfs: usage!.p, pdfLimit: LIMITS[p.plan].pdfPerMonth, resetsOn: usage!.resets },
  };
}

export async function requestGuardian(userId: string, email: string) {
  const u = await one<{ email: string; locale: Locale }>(pool, 'select email, locale from users where id = $1', [userId]);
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
    await sendMail(guardianMail(email, u.email, `${env.PUBLIC_URL}/veli/${token}`, u.locale));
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
