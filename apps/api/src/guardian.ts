import type { Locale } from '@telafi/shared';
import { access } from './access.ts';
import { hash } from './crypto.ts';
import { one, pool } from './db.ts';
import { esc, ltr, page } from './html.ts';
import { t } from './texts.ts';
import { deleteAccount } from './users.ts';

type Row = { id: string; user_id: string; email: string; locale: Locale; approved_at: Date | null; revoked_at: Date | null };
/** Yalnızca en son gönderilen bağlantı geçerlidir; öğrenci 18 yaşını geçince o da kapanır. */
async function find(token: string) {
  const r = await one<Row>(pool, `
  select g.id, g.user_id, u.email, u.locale, g.approved_at, g.revoked_at from guardian_consents g join users u on u.id = g.user_id
  where g.token_hash = $1 and not exists (select 1 from guardian_consents n where n.user_id = g.user_id and n.requested_at > g.requested_at)`, [hash('guardian', token)]);
  return r && (await access(pool, r.user_id)).minor ? r : undefined;
}

const withEmail = (l: Locale, key: 'guardian.body' | 'guardian.approvedBody', email: string) => esc(t(l, key, { email: '\u0001' })).replace('\u0001', ltr(email));
const gone = (l: Locale) => page(l, t(l, 'guardian.goneTitle'), `<h1>${esc(t(l, 'guardian.goneTitle'))}</h1><p>${esc(t(l, 'guardian.goneBody'))}</p>`);

function view(r: Row) {
  const l = r.locale;
  const box = (name: string, label: string) => `<label><input type="checkbox" name="${name}" value="1" required><span>${esc(label)}</span></label>`;
  const approve = `<form method="post">${box('beyan', t(l, 'guardian.declare'))}<button name="islem" value="onay">${esc(t(l, 'guardian.approve'))}</button></form>`;
  const remove = `<hr><form method="post">${box('eminim', t(l, 'guardian.deleteConfirm'))}<button class="r" name="islem" value="sil">${esc(t(l, 'guardian.delete'))}</button></form>`;
  const legal = `<p class="m"><a href="/aydinlatma?dil=${l}">telafi.digiones.com/aydinlatma</a></p>`;
  if (r.revoked_at) return page(l, t(l, 'guardian.revokedTitle'), `<h1>${esc(t(l, 'guardian.revokedTitle'))}</h1><p>${esc(t(l, 'guardian.revokedBody'))}</p>${approve}${remove}`);
  if (r.approved_at)
    return page(l, t(l, 'guardian.approvedTitle'), `<h1>${esc(t(l, 'guardian.approvedTitle'))}</h1><p>${withEmail(l, 'guardian.approvedBody', r.email)}</p><p class="m">${esc(t(l, 'guardian.keep'))}</p><form method="post"><button class="s" name="islem" value="geri">${esc(t(l, 'guardian.revoke'))}</button></form>${remove}`);
  const items = (['guardian.item1', 'guardian.item2', 'guardian.item3'] as const).map((k) => `<li>${esc(t(l, k))}</li>`).join('');
  return page(l, t(l, 'guardian.title'), `<h1>${esc(t(l, 'guardian.title'))}</h1><p>${withEmail(l, 'guardian.body', r.email)}</p><ul>${items}</ul>${legal}${approve}<p class="m">${esc(t(l, 'guardian.ignore'))}</p>${remove}`);
}

/** GET hiçbir şeyi değiştirmez: mail tarayıcıları bağlantıyı açınca onay verilmiş olmasın. */
export async function guardianPage(token: string, fallback: Locale) {
  const r = await find(token);
  return r ? { status: 200 as const, html: view(r) } : { status: 404 as const, html: gone(fallback) };
}

export async function guardianAction(token: string, form: Record<string, unknown>, fallback: Locale) {
  const r = await find(token);
  if (!r) return { status: 404 as const, html: gone(fallback) };
  if (form.islem === 'onay' && form.beyan === '1') await pool.query('update guardian_consents set approved_at = now(), revoked_at = null where id = $1', [r.id]);
  else if (form.islem === 'geri') await pool.query('update guardian_consents set revoked_at = now() where id = $1 and approved_at is not null', [r.id]);
  else if (form.islem === 'sil' && form.eminim === '1') {
    await deleteAccount(r.user_id);
    return { status: 200 as const, html: page(r.locale, t(r.locale, 'guardian.deletedTitle'), `<h1>${esc(t(r.locale, 'guardian.deletedTitle'))}</h1><p>${esc(t(r.locale, 'guardian.deletedBody'))}</p>`) };
  }
  return { status: 200 as const, html: view((await find(token))!) };
}
