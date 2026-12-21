// Mağaza metinlerini App Store Connect sınırlarına göre denetler. Kaynaklar docs/MAGAZA.md içinde.
import { readdirSync, readFileSync } from 'node:fs';
import { LIMITS, PAGES, PRODUCTS } from '../packages/shared/src/index.ts';

const root = new URL('../store/', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));
const bad = [];
const check = (ok, message) => { if (!ok) bad.push(message); };
const chars = (s) => [...s].length;
const bytes = (s) => Buffer.byteLength(s, 'utf8');
const LOCALES = { tr: 'tr', 'en-US': 'en', 'de-DE': 'de', 'ar-SA': 'ar', ru: 'ru' };
const same = (got, name) => check(Object.keys(got).sort().join() === Object.keys(LOCALES).sort().join(), `${name}: diller eksik ya da fazla`);

/** Alan: en az, en çok karakter. */
const FIELDS = { name: [2, 30], subtitle: [2, 30], promotionalText: [1, 170], description: [10, 4000], whatsNew: [4, 4000] };
const PRICE = /[₺$€₽]|\d\s?(TL|TRY|USD|EUR)\b/;
const HYPE = /sınırsız|unlimited|unbegrenzt|безлимит|غير محدود|garanti|guarantee/i;

same(Object.fromEntries(readdirSync(new URL('metadata/', root)).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), 1])), 'metadata');
const sizes = [];
for (const [locale, dil] of Object.entries(LOCALES)) {
  const m = json(`metadata/${locale}.json`);
  for (const [field, [min, max]] of Object.entries(FIELDS)) {
    const n = chars(m[field] ?? '');
    check(n >= min && n <= max, `${locale}.${field}: ${n} karakter, sınır ${min}-${max}`);
    check(m[field] === m[field]?.trim(), `${locale}.${field}: başta ya da sonda boşluk var`);
    check(!PRICE.test(m[field]), `${locale}.${field}: fiyat yazılmış`);
    check(!HYPE.test(m[field]), `${locale}.${field}: tutulamayacak söz`);
  }
  // Anahtar kelimelerin sınırı karakter değil bayt; Türkçe, Arapça ve Rusça harfler iki bayt tutar.
  const words = m.keywords.split(',');
  check(bytes(m.keywords) <= 100, `${locale}.keywords: ${bytes(m.keywords)} bayt, sınır 100`);
  check(words.every((w) => chars(w) > 2 && w === w.trim()), `${locale}.keywords: kısa ya da boşluklu kelime var`);
  check(new Set(words).size === words.length, `${locale}.keywords: tekrar eden kelime var`);
  check(!/ösym|osym|\bmeb\b|telafi/i.test(m.keywords), `${locale}.keywords: kurum ya da uygulama adı var`);
  for (const page of [PAGES.terms, PAGES.privacy]) check(m.description.includes(`https://telafi.digiones.com${page}?dil=${dil}`), `${locale}.description: ${page} bağlantısı yok`);
  check(m.privacyPolicyUrl.endsWith(`${PAGES.privacy}?dil=${dil}`) && m.supportUrl.endsWith(`${PAGES.support}?dil=${dil}`), `${locale}: adresler yanlış`);
  for (const n of [LIMITS.free.questionsPerMonth, LIMITS.plus.questionsPerMonth, LIMITS.plus.pdfPerDay, LIMITS.plus.pdfPerMonth])
    check(new RegExp(`(?<!\\d)${n}(?!\\d)`).test(m.description), `${locale}.description: ${n} sınırı yazmıyor`);
  sizes.push({ dil: locale, ad: chars(m.name), altBaslik: chars(m.subtitle), tanitim: chars(m.promotionalText), anahtarBayt: bytes(m.keywords), aciklama: chars(m.description) });
}

const subs = json('subscriptions.json');
same(subs.group.displayName, 'abonelik grubu');
check(subs.products.map((p) => p.productId).sort().join() === Object.values(PRODUCTS).sort().join(), 'abonelik: ürün kimlikleri PRODUCTS ile aynı değil');
for (const p of subs.products) {
  check(chars(p.referenceName) <= 64, `${p.productId}: referans adı uzun`);
  same(p.displayName, p.productId);
  same(p.description, p.productId);
  for (const l of Object.keys(LOCALES)) {
    const [n, d] = [p.displayName[l], p.description[l]];
    check(chars(n) >= 2 && chars(n) <= 30, `${p.productId}.${l}: ad ${chars(n)} karakter, sınır 2-30`);
    check(chars(d) >= 1 && chars(d) <= 45, `${p.productId}.${l}: açıklama ${chars(d)} karakter, sınır 45`);
    check(!PRICE.test(n + d) && !HYPE.test(n + d), `${p.productId}.${l}: fiyat ya da tutulamayacak söz`);
  }
}

const { screens } = json('screenshots.json');
check(screens.length >= 1 && screens.length <= 10, 'ekran görüntüsü sayısı 1-10 olmalı');
for (const s of screens) {
  same(s.caption, `ekran ${s.id}`);
  // Bu sınır Apple'ın değil bizim: başlık iki satıra sığsın.
  for (const [l, c] of Object.entries(s.caption)) check(chars(c) >= 2 && chars(c) <= 34, `ekran ${s.id}.${l}: ${chars(c)} karakter`);
}

const notes = read('review-notes.md').split(/<!-- paste:(?:start|end) -->/)[1]?.trim() ?? '';
check(notes && bytes(notes) <= 4000, `inceleme notu: ${bytes(notes)} bayt, sınır 4000`);
check(!/[\w.+-]+@[\w-]+\.\w+/.test(read('review-notes.md')), 'inceleme notunda e-posta adresi var');

console.table(sizes);
console.log(`İnceleme notu: ${bytes(notes)} bayt`);
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log('Mağaza metinleri sınırların içinde.');
