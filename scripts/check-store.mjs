// Mağaza metinlerini App Store Connect sınırlarına göre denetler. Kaynaklar docs/MAGAZA.md içinde.
import { readFileSync } from 'node:fs';
import { LIMITS, PAGES, PRODUCTS } from '../packages/shared/src/index.ts';

const root = new URL('../store/', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));
const bad = [];
const check = (ok, message) => { if (!ok) bad.push(message); };
const chars = (s) => [...s].length;
const bytes = (s) => Buffer.byteLength(s, 'utf8');

/** Alan: en az, en çok karakter. */
const FIELDS = { name: [2, 30], subtitle: [2, 30], promotionalText: [1, 170], description: [10, 4000], whatsNew: [4, 4000] };
const PRICE = /[₺$€]|\d\s?(TL|TRY|USD|EUR)\b/;
const HYPE = /sınırsız|garanti/i;

const m = json('metadata/tr.json');
for (const [field, [min, max]] of Object.entries(FIELDS)) {
  const n = chars(m[field] ?? '');
  check(n >= min && n <= max, `${field}: ${n} karakter, sınır ${min}-${max}`);
  check(m[field] === m[field]?.trim(), `${field}: başta ya da sonda boşluk var`);
  check(!PRICE.test(m[field]), `${field}: fiyat yazılmış`);
  check(!HYPE.test(m[field]), `${field}: tutulamayacak söz`);
}
// Anahtar kelimelerin sınırı karakter değil bayt; Türkçe harfler iki bayt tutar.
const words = m.keywords.split(',');
check(bytes(m.keywords) <= 100, `keywords: ${bytes(m.keywords)} bayt, sınır 100`);
check(words.every((w) => chars(w) > 2 && w === w.trim()), 'keywords: kısa ya da boşluklu kelime var');
check(new Set(words).size === words.length, 'keywords: tekrar eden kelime var');
check(!/ösym|osym|\bmeb\b|telafi/i.test(m.keywords), 'keywords: kurum ya da uygulama adı var');
for (const page of [PAGES.terms, PAGES.privacy]) check(m.description.includes(`https://telafi.digiones.com${page}`), `description: ${page} bağlantısı yok`);
check(m.privacyPolicyUrl.endsWith(PAGES.privacy) && m.supportUrl.endsWith(PAGES.support), 'adresler yanlış');
for (const n of [LIMITS.free.questionsPerMonth, LIMITS.plus.questionsPerMonth, LIMITS.plus.pdfPerDay, LIMITS.plus.pdfPerMonth])
  check(new RegExp(`(?<!\\d)${n}(?!\\d)`).test(m.description), `description: ${n} sınırı yazmıyor`);

const subs = json('subscriptions.json');
check(subs.products.map((p) => p.productId).sort().join() === Object.values(PRODUCTS).sort().join(), 'abonelik: ürün kimlikleri PRODUCTS ile aynı değil');
for (const p of subs.products) {
  check(chars(p.referenceName) <= 64, `${p.productId}: referans adı uzun`);
  const [n, d] = [p.displayName, p.description];
  check(chars(n) >= 2 && chars(n) <= 30, `${p.productId}: ad ${chars(n)} karakter, sınır 2-30`);
  check(chars(d) >= 1 && chars(d) <= 45, `${p.productId}: açıklama ${chars(d)} karakter, sınır 45`);
  check(!PRICE.test(n + d) && !HYPE.test(n + d), `${p.productId}: fiyat ya da tutulamayacak söz`);
}

const { screens, banners } = json('screenshots.json');
check(screens.length >= 1 && screens.length <= 10, 'ekran görüntüsü sayısı 1-10 olmalı');
for (const s of [...screens, ...banners]) {
  // Bu sınırlar Apple'ın değil bizim: başlık küçük resimde de okunsun.
  check(s.lines.length <= 3 && s.lines.every((l) => chars(l) >= 2 && chars(l) <= 26), `görsel ${s.id}: başlık en çok 3 satır, satır 2-26 karakter`);
  // Mağaza görselinde fiyat ya da "ücretsiz" yazmaz (App Review 2.3.7).
  check(!/₺|\bTL\b|ücretsiz|bedava|%/i.test(s.lines.join(' ')), `görsel ${s.id}: başlıkta fiyat ifadesi var`);
}

const notes = read('review-notes.md').split(/<!-- paste:(?:start|end) -->/)[1]?.trim() ?? '';
check(notes && bytes(notes) <= 4000, `inceleme notu: ${bytes(notes)} bayt, sınır 4000`);
check(!/[\w.+-]+@[\w-]+\.\w+/.test(read('review-notes.md')), 'inceleme notunda e-posta adresi var');

console.table({ ad: chars(m.name), altBaslik: chars(m.subtitle), tanitim: chars(m.promotionalText), anahtarBayt: bytes(m.keywords), aciklama: chars(m.description) });
console.log(`İnceleme notu: ${bytes(notes)} bayt`);
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log('Mağaza metinleri sınırların içinde.');
