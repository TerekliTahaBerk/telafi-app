import { readFileSync } from 'node:fs';
import { LOCALES, type Locale, PAGES } from '@telafi/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { env } from '../src/env.ts';
import { BACKUP_DAYS, type Block, LEGAL, LEGAL_KINDS, legalPage } from '../src/legal.ts';

const cases = LOCALES.flatMap((l) => LEGAL_KINDS.map((k) => [l, k] as const));
const strings = (b: Block) => (typeof b === 'string' ? [b] : Array.isArray(b) ? b : [b.mail]);
const all = (l: Locale, k: (typeof LEGAL_KINDS)[number]) => {
  const d = LEGAL[l].docs[k];
  return [d.title, d.intro, ...d.sections.flatMap((s) => [s.h, ...s.b.flatMap(strings)])];
};
const names = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
const links = (s: string) => [...s.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!.replace(/support\.apple\.com\/[a-z-]+/, 'support.apple.com/*')).join();
const original = { SUPPORT_EMAIL: env.SUPPORT_EMAIL, SELLER_NAME: env.SELLER_NAME };
afterEach(() => { Object.assign(env, original); });

describe('hukuki sayfalar', () => {
  it.each(cases)('%s/%s üretilir', (l, k) => {
    const html = legalPage(k, l);
    expect(html).toContain(`<html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}">`);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html.match(/<h2>/g)).toHaveLength(LEGAL[l].docs[k].sections.length);
    // Yerleşmemiş değişken ya da çevrilmemiş bağlantı kalmasın.
    expect(html.split('</style>')[1]).not.toMatch(/\{\w+\}|\]\(|\u0001|undefined/);
    for (const o of LOCALES) expect(html).toContain(`href="${PAGES[k]}?dil=${o}" lang="${o}"`);
    for (const o of LEGAL_KINDS.filter((x) => x !== k)) expect(html).toContain(`href="${PAGES[o]}?dil=${l}"`);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it.each(cases)('%s/%s Türkçe metinle aynı yapıda', (l, k) => {
    const [a, b] = [LEGAL.tr.docs[k], LEGAL[l].docs[k]];
    const shape = (d: typeof a) => d.sections.map((s) => s.b.map((x) => (Array.isArray(x) ? `liste${x.length}` : typeof x === 'string' ? 'p' : 'mail')).join());
    expect(shape(b)).toEqual(shape(a));
    const [ta, tb] = [all('tr', k), all(l, k)];
    expect(tb.every((s) => s.trim().length > 1)).toBe(true);
    expect(tb.map(names)).toEqual(ta.map(names));
    expect(tb.map(links)).toEqual(ta.map(links));
  });

  it('satıcı adı kaçışlı yazılır', () => {
    env.SELLER_NAME = '<b>A & B</b>';
    const html = legalPage('terms', 'tr');
    expect(html).not.toContain('<b>A');
    expect(html).toContain('&#60;b&#62;A &#38; B');
  });

  it('destek adresi yoksa uydurma adres ya da boş cümle çıkmaz', () => {
    env.SUPPORT_EMAIL = undefined;
    for (const [l, k] of cases) {
      const html = legalPage(k, l);
      expect(html).not.toMatch(/mailto:|<p><\/p>/);
      // Yalnızca mail satırından oluşan bölüm başlıksız kalmasın.
      expect(html).not.toMatch(/<\/h2>(<h2>|<footer>)/);
    }
    env.SUPPORT_EMAIL = 'destek@ornek.test';
    for (const l of LOCALES) for (const k of LEGAL_KINDS) expect(legalPage(k, l)).toContain('href="mailto:destek@ornek.test"');
  });

  it('yedek süresi yedek betiğiyle uyuşur', () => {
    const days = Number(readFileSync(new URL('../../../deploy/yedek.sh', import.meta.url), 'utf8').match(/-mtime \+(\d+)/)![1]);
    // find +N, N+1 günü dolmuş dosyayı bulur; tur günde bir döndüğü için bir gün daha eklenir.
    expect(BACKUP_DAYS).toBeGreaterThanOrEqual(days + 2);
  });
});
