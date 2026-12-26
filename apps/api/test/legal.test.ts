import { readFileSync } from 'node:fs';
import { AI_CONSENT_VERSION, PAGES } from '@telafi/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { env } from '../src/env.ts';
import { BACKUP_DAYS, LEGAL, LEGAL_KINDS, legalPage } from '../src/legal.ts';
import { PROBLEM_DAYS } from '../src/problems.ts';
import { oldPlus } from '../src/users.ts';

const until = oldPlus.map((o) => o.until);
const original = { SUPPORT_EMAIL: env.SUPPORT_EMAIL, SELLER_NAME: env.SELLER_NAME };
afterEach(() => { Object.assign(env, original); oldPlus.forEach((o, n) => { o.until = until[n]!; }); });

describe('hukuki sayfalar', () => {
  it.each(LEGAL_KINDS)('%s üretilir', (k) => {
    const html = legalPage(k);
    expect(html).toContain('<html lang="tr">');
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html.match(/<h2>/g)).toHaveLength(LEGAL.docs[k].sections.length);
    // Yerleşmemiş değişken ya da çevrilmemiş bağlantı kalmasın.
    expect(html.split('</style>')[1]).not.toMatch(/\{\w+\}|\]\(|\u0001|undefined/);
    for (const o of LEGAL_KINDS.filter((x) => x !== k)) expect(html).toContain(`href="${PAGES[o]}"`);
  });

  it('satıcı adı kaçışlı yazılır', () => {
    env.SELLER_NAME = '<b>A & B</b>';
    const html = legalPage('terms');
    expect(html).not.toContain('<b>A');
    expect(html).toContain('&#60;b&#62;A &#38; B');
  });

  it('destek adresi yoksa uydurma adres ya da boş cümle çıkmaz', () => {
    env.SUPPORT_EMAIL = undefined;
    for (const k of LEGAL_KINDS) {
      const html = legalPage(k);
      expect(html).not.toMatch(/mailto:|<p><\/p>/);
      // Yalnızca mail satırından oluşan bölüm başlıksız kalmasın.
      expect(html).not.toMatch(/<\/h2>(<h2>|<footer>)/);
    }
    env.SUPPORT_EMAIL = 'destek@ornek.test';
    for (const k of LEGAL_KINDS) expect(legalPage(k)).toContain('href="mailto:destek@ornek.test"');
  });

  it('koşullar, o gün Plus alana verilen soru hakkını yazar', () => {
    const [tomorrow, yesterday] = [new Date(Date.now() + 86400e3), new Date(Date.now() - 86400e3)];
    for (const [first, second, n] of [[tomorrow, null, 500], [yesterday, null, 300], [yesterday, tomorrow, 300], [yesterday, yesterday, 200]] as const) {
      oldPlus[0]!.until = first;
      oldPlus[1]!.until = second;
      expect(legalPage('terms')).toContain(`ayda ${n} soru`);
    }
  });

  it('koşullar hakkın kişinin kendi gününde yenilendiğini söyler', () => {
    const html = legalPage('terms');
    expect(html).toContain('Ücretsiz planda ilk dönem kayıt olduğun gün, Plus’ta Plus’ı aldığın an başlar.');
    expect(html).not.toContain('ayın birinde');
  });

  it('abonelik bildiriminin gittiği şirket iki metinde de yazar', () => {
    for (const k of ['privacy', 'notice'] as const) {
      const html = legalPage(k);
      expect(html).toContain('RevenueCat, Inc.');
      expect(html).toContain('<time datetime="2026-12-26">');
    }
  });

  it('hata bildiriminin gittiği şirket iki metinde de yazar; yapay zekâ izninin sürümü değişmez', () => {
    for (const k of ['privacy', 'notice'] as const) {
      expect(legalPage(k)).toContain('Slack Technologies Limited');
      expect(legalPage(k)).toContain('Aynı hataların Slack’teki kısa bildirimi');
    }
    expect(legalPage('privacy')).not.toContain('Bu kaydı da yalnızca uygulamayı işleten kişi görür');
    expect(legalPage('notice')).toContain('Hata bildirimi sağlayıcımız İrlanda’dadır, veriyi ABD’de de işler.');
    expect(AI_CONSENT_VERSION).toBe('2026-12-25');
  });

  it('hata kaydında ne olduğu ve süresi iki metinde de yazar', () => {
    for (const k of ['privacy', 'notice'] as const) expect(legalPage(k)).toContain(`Hata kayıtları: ${PROBLEM_DAYS} gün.`);
    expect(legalPage('privacy')).toContain('hatanın teknik metni, çıktığı ekran, uygulama ve iOS sürümü');
    expect(legalPage('notice')).toContain('Uygulamada ve sunucuda çıkan hataların teknik kaydı');
  });

  it('kullanım saati ölçümü ve süresi iki metinde de yazar', () => {
    for (const k of ['privacy', 'notice'] as const) expect(legalPage(k)).toContain('Uygulamayı kullandığın gün ve saatler: 1 yıl.');
    expect(legalPage('privacy')).toContain('uygulamayı hangi gün ve saatte kullandığın');
    expect(legalPage('notice')).toContain('Uygulamanın kullanıldığı gün ve saatler ile okutulan, kaydedilen ve çözülen soru sayısı');
  });

  it('kaldırılan veli onayı hiçbir sayfada şart gibi yazmaz', () => {
    for (const k of LEGAL_KINDS) expect(legalPage(k)).not.toMatch(/onaylamadan|onayı gerekir|onay mailindeki/);
  });

  it('yedek süresi yedek betiğiyle uyuşur', () => {
    const days = Number(readFileSync(new URL('../../../deploy/yedek.sh', import.meta.url), 'utf8').match(/-mtime \+(\d+)/)![1]);
    // find +N, N+1 günü dolmuş dosyayı bulur; tur günde bir döndüğü için bir gün daha eklenir.
    expect(BACKUP_DAYS).toBeGreaterThanOrEqual(days + 2);
  });
});
