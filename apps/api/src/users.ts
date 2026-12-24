import { AI_CONSENT_VERSION, LIMITS, type Me, PRODUCTS } from '@telafi/shared';
import { access } from './access.ts';
import { hash, newToken } from './crypto.ts';
import { type Db, lockUser, one, pool, tx } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { limit } from './limit.ts';
import { log } from './log.ts';
import { reportCaught } from './problems.ts';
import { enqueue } from './queue.ts';
import { storage, userPrefix } from './storage.ts';

/** Aylık haklar Türkiye saatine göre ayın birinde yenilenir. */
export const MONTH_START = "(date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')";

/**
 * 1.0.0 Plus'ı ayda 500 soru diye satıyordu. 300 yazan 1.0.2, 24 Aralık 2026'da onaylandı; eski sürümlerin güncellenmesi için bir hafta bırakıldı.
 * `until` gününden önce başlayan dönem, bitene kadar 500'de kalır. null olursa herkes 500 alır.
 */
export const oldPlus: { questionsPerMonth: number; until: Date | null } = { questionsPerMonth: 500, until: new Date('2027-01-01T00:00:00+03:00') };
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

/** 1.0.2 ve öncesi doğum yılı ile veli onayı adımlarını bu alanlara bakarak gösterir. Herkese "geçildi" denir, yeni uygulama okumaz. */
const PASSED = { birthYear: 2000, isMinor: false, guardian: { status: 'not_needed', email: null } };

export async function me(db: Db, userId: string): Promise<Me> {
  const u = await one(db, 'select * from users where id = $1', [userId]);
  if (!u) throw new ApiFail('unauthorized');
  const [a, p, usage] = [await access(db, userId), await plan(db, userId), await one(db, `
    select count(*) filter (where kind = 'question')::int as q, count(*) filter (where kind = 'pdf')::int as p,
      to_char(date_trunc('month', now() at time zone 'Europe/Istanbul') + interval '1 month', 'YYYY-MM-DD') as resets
    from usage_events where user_id = $1 and at >= ${MONTH_START}`, [userId])];
  return {
    ...PASSED, id: u.id, email: u.email, exam: u.exam, track: u.track, aiConsent: a.aiConsent,
    plan: p.plan, planUntil: p.until?.toISOString() ?? null, planAutoRenew: p.autoRenew, appAccountToken: u.app_account_token,
    usage: { questions: usage!.q, questionLimit: p.questions, pdfs: usage!.p, pdfLimit: LIMITS[p.plan].pdfPerMonth, resetsOn: usage!.resets },
  };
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
    await reportCaught('job', e, { place: 'purge-files' });
    await storage.removePrefix(prefix);
  }
  log('info', 'account_deleted');
}
