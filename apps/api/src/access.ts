import { type Db, one } from './db.ts';
import { ApiFail } from './errors.ts';

export type Access = { exists: boolean; aiConsent: boolean };

/** Yapay zekâ izninin tek kaynağı. Her çağrıda veritabanından okunur, saklanmaz. */
export async function access(db: Db, userId: string): Promise<Access> {
  const r = await one<{ ai: boolean }>(db, `
    select a.id is not null as ai from users u
    left join ai_consents a on a.user_id = u.id and a.revoked_at is null
    where u.id = $1`, [userId]);
  return { exists: Boolean(r), aiConsent: Boolean(r?.ai) };
}

/** Fotoğraf yüklemeden ve modele her istekten hemen önce çağrılır. */
export async function assertAiAllowed(db: Db, userId: string) {
  const a = await access(db, userId);
  if (!a.exists) throw new ApiFail('not_found');
  if (!a.aiConsent) throw new ApiFail('ai_consent_required');
}
