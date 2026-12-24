import { AI_CONSENT_VERSION, LIMITS, type Me } from '@telafi/shared';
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

/**
 * Mağazadaki sürümlerin Plus için yazdığı eski soru hakları. `until` gününden önce başlayan dönem, bitene kadar o hakla sürer.
 * 1.0.0 ayda 500, 1.0.2 ayda 300 yazıyor; 200 yazan 1.0.3 yayına çıkıp eskiler güncellenince 300'ün günü konur. null: daha bitmedi.
 */
export const oldPlus: { questions: number; until: Date | null }[] = [{ questions: 500, until: new Date('2027-01-01T00:00:00+03:00') }, { questions: 300, until: null }];
export const plusQuestions = (periodStart: Date) =>
  oldPlus.find((o) => !o.until || periodStart < o.until)?.questions ?? LIMITS.plus.questionsPerMonth;

export async function plan(db: Db, userId: string) {
  const p = await one<{ product_id: string | null; expires_at: Date | null; auto_renew: boolean | null; started_at: Date; from_at: Date; resets: string }>(db, `select product_id, expires_at, auto_renew, started_at, from_at,
    to_char(next_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD') as resets from plans where user_id = $1`, [userId]);
  if (!p) throw new ApiFail('unauthorized');
  const plus = p.product_id !== null;
  return {
    plan: plus ? ('plus' as const) : ('free' as const), questions: plus ? plusQuestions(p.started_at) : LIMITS.free.questionsPerMonth,
    until: p.expires_at, autoRenew: Boolean(p.auto_renew),
    /** Bu andan beri kullanılan hak sayılır (`plans`, 010_hak_donemi.sql). */ from: p.from_at, resetsOn: p.resets,
  };
}

/** 1.0.2 ve öncesi doğum yılı ile veli onayı adımlarını bu alanlara bakarak gösterir. Herkese "geçildi" denir, yeni uygulama okumaz. */
const PASSED = { birthYear: 2000, isMinor: false, guardian: { status: 'not_needed', email: null } };

export async function me(db: Db, userId: string): Promise<Me> {
  const u = await one(db, 'select * from users where id = $1', [userId]);
  if (!u) throw new ApiFail('unauthorized');
  const [a, p] = [await access(db, userId), await plan(db, userId)];
  const usage = await one(db, `select count(*) filter (where kind = 'question')::int as q, count(*) filter (where kind = 'pdf')::int as p
    from usage_events where user_id = $1 and at >= $2`, [userId, p.from]);
  return {
    ...PASSED, id: u.id, email: u.email, exam: u.exam, track: u.track, aiConsent: a.aiConsent,
    plan: p.plan, planUntil: p.until?.toISOString() ?? null, planAutoRenew: p.autoRenew, appAccountToken: u.app_account_token,
    usage: { questions: usage!.q, questionLimit: p.questions, pdfs: usage!.p, pdfLimit: LIMITS[p.plan].pdfPerMonth, resetsOn: p.resetsOn },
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
