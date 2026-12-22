import { access } from './access.ts';
import { hash } from './crypto.ts';
import { one, pool } from './db.ts';
import { esc, page } from './html.ts';
import { t } from './texts.ts';
import { deleteAccount } from './users.ts';

type Row = { id: string; user_id: string; email: string; approved_at: Date | null; revoked_at: Date | null };
/** Yalnızca en son gönderilen bağlantı geçerlidir; öğrenci 18 yaşını geçince o da kapanır. */
async function find(token: string) {
  const r = await one<Row>(pool, `
  select g.id, g.user_id, u.email, g.approved_at, g.revoked_at from guardian_consents g join users u on u.id = g.user_id
  where g.token_hash = $1 and not exists (select 1 from guardian_consents n where n.user_id = g.user_id and n.requested_at > g.requested_at)`, [hash('guardian', token)]);
  return r && (await access(pool, r.user_id)).minor ? r : undefined;
}

const gone = () => page(t('guardian.goneTitle'), `<h1>${esc(t('guardian.goneTitle'))}</h1><p>${esc(t('guardian.goneBody'))}</p>`);

function view(r: Row) {
  const box = (name: string, label: string) => `<label><input type="checkbox" name="${name}" value="1" required><span>${esc(label)}</span></label>`;
  const approve = `<form method="post">${box('beyan', t('guardian.declare'))}<button name="islem" value="onay">${esc(t('guardian.approve'))}</button></form>`;
  const remove = `<hr><form method="post">${box('eminim', t('guardian.deleteConfirm'))}<button class="r" name="islem" value="sil">${esc(t('guardian.delete'))}</button></form>`;
  const legal = `<p class="m"><a href="/aydinlatma">telafi.digiones.com/aydinlatma</a></p>`;
  if (r.revoked_at) return page(t('guardian.revokedTitle'), `<h1>${esc(t('guardian.revokedTitle'))}</h1><p>${esc(t('guardian.revokedBody'))}</p>${approve}${remove}`);
  if (r.approved_at)
    return page(t('guardian.approvedTitle'), `<h1>${esc(t('guardian.approvedTitle'))}</h1><p>${esc(t('guardian.approvedBody', { email: r.email }))}</p><p class="m">${esc(t('guardian.keep'))}</p><form method="post"><button class="s" name="islem" value="geri">${esc(t('guardian.revoke'))}</button></form>${remove}`);
  const items = (['guardian.item1', 'guardian.item2', 'guardian.item3'] as const).map((k) => `<li>${esc(t(k))}</li>`).join('');
  return page(t('guardian.title'), `<h1>${esc(t('guardian.title'))}</h1><p>${esc(t('guardian.body', { email: r.email }))}</p><ul>${items}</ul>${legal}${approve}<p class="m">${esc(t('guardian.ignore'))}</p>${remove}`);
}

/** GET hiçbir şeyi değiştirmez: mail tarayıcıları bağlantıyı açınca onay verilmiş olmasın. */
export async function guardianPage(token: string) {
  const r = await find(token);
  return r ? { status: 200 as const, html: view(r) } : { status: 404 as const, html: gone() };
}

export async function guardianAction(token: string, form: Record<string, unknown>) {
  const r = await find(token);
  if (!r) return { status: 404 as const, html: gone() };
  if (form.islem === 'onay' && form.beyan === '1') await pool.query('update guardian_consents set approved_at = now(), revoked_at = null where id = $1', [r.id]);
  else if (form.islem === 'geri') await pool.query('update guardian_consents set revoked_at = now() where id = $1 and approved_at is not null', [r.id]);
  else if (form.islem === 'sil' && form.eminim === '1') {
    await deleteAccount(r.user_id);
    return { status: 200 as const, html: page(t('guardian.deletedTitle'), `<h1>${esc(t('guardian.deletedTitle'))}</h1><p>${esc(t('guardian.deletedBody'))}</p>`) };
  }
  return { status: 200 as const, html: view((await find(token))!) };
}
