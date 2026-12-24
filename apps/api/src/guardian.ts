import { hash } from './crypto.ts';
import { one, pool } from './db.ts';
import { esc, page } from './html.ts';
import { t } from './texts.ts';
import { deleteAccount } from './users.ts';

/**
 * Veli onayı 25 Aralık 2026'da kalktı, yeni mail gitmez. Daha önce giden mailler veliye hesabı silebileceğini söylediği için
 * bağlantıları çalışmayı sürdürür. Yalnızca en son gönderilen geçerlidir; yazılan doğum yılına göre 18'ini geçen öğrencide o da kapanır.
 */
const find = (token: string) => one<{ user_id: string; email: string }>(pool, `
  select g.user_id, u.email from guardian_consents g join users u on u.id = g.user_id
  where g.token_hash = $1 and (u.birth_year is null or extract(year from now() at time zone 'utc') - u.birth_year <= 18)
    and not exists (select 1 from guardian_consents n where n.user_id = g.user_id and n.requested_at > g.requested_at)`, [hash('guardian', token)]);

const text = (title: string, body: string, more = '') => page(title, `<h1>${esc(title)}</h1><p>${esc(body)}</p>${more}`);
const gone = () => ({ status: 404 as const, html: text(t('guardian.goneTitle'), t('guardian.goneBody')) });

/** GET hiçbir şeyi değiştirmez: mail tarayıcıları bağlantıyı açınca hesap silinmesin. */
export async function guardianPage(token: string) {
  const r = await find(token);
  if (!r) return gone();
  const remove = `<hr><form method="post"><label><input type="checkbox" name="eminim" value="1" required><span>${esc(t('guardian.deleteConfirm'))}</span></label><button class="r" name="islem" value="sil">${esc(t('guardian.delete'))}</button></form>`;
  return { status: 200 as const, html: text(t('guardian.title'), t('guardian.body', { email: r.email }), `<p class="m"><a href="/aydinlatma">telafi.digiones.com/aydinlatma</a></p>${remove}`) };
}

export async function guardianAction(token: string, form: Record<string, unknown>) {
  const r = await find(token);
  if (!r || form.islem !== 'sil' || form.eminim !== '1') return guardianPage(token);
  await deleteAccount(r.user_id);
  return { status: 200 as const, html: text(t('guardian.deletedTitle'), t('guardian.deletedBody')) };
}
