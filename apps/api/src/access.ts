import { isMinorByYear, type Me } from '@telafi/shared';
import { type Db, one } from './db.ts';
import { ApiFail } from './errors.ts';

export type Guardian = Me['guardian'];
export type Access = { exists: boolean; ageKnown: boolean; minor: boolean; guardian: Guardian; aiConsent: boolean };

/** Yaş, veli onayı ve yapay zekâ izninin tek kaynağı. Her çağrıda veritabanından okunur, saklanmaz. */
export async function access(db: Db, userId: string, now = new Date()): Promise<Access> {
  const r = await one(db, `
    select u.birth_year, g.guardian_email, g.approved_at, g.revoked_at, a.id is not null as ai
    from users u
    left join lateral (select * from guardian_consents where user_id = u.id order by requested_at desc, id desc limit 1) g on true
    left join ai_consents a on a.user_id = u.id and a.revoked_at is null
    where u.id = $1`, [userId]);
  if (!r) return { exists: false, ageKnown: false, minor: true, guardian: { status: 'missing', email: null }, aiConsent: false };
  // Yaş bilinmiyorsa 18 altı sayılır.
  const minor = r.birth_year === null || isMinorByYear(r.birth_year, now);
  const status: Guardian['status'] = !minor ? 'not_needed' : r.revoked_at ? 'revoked' : r.approved_at ? 'approved' : r.guardian_email ? 'pending' : 'missing';
  return { exists: true, ageKnown: r.birth_year !== null, minor, guardian: { status, email: minor ? r.guardian_email : null }, aiConsent: r.ai };
}

/** Yeni soru eklemeden önce: 18 altında veli onayı gerekir. */
export async function assertMayAdd(db: Db, userId: string) {
  const a = await access(db, userId);
  if (!a.exists) throw new ApiFail('not_found');
  if (a.guardian.status !== 'not_needed' && a.guardian.status !== 'approved') throw new ApiFail('guardian_required');
  return a;
}
/** Fotoğraf yüklemeden ve modele her istekten hemen önce çağrılır. */
export async function assertAiAllowed(db: Db, userId: string) {
  if (!(await assertMayAdd(db, userId)).aiConsent) throw new ApiFail('ai_consent_required');
}
