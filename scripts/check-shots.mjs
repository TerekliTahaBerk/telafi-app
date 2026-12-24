/** Mağaza ekran görüntülerinin ve banner'ların boyutunu, biçimini ve saydamlığını denetler: `node scripts/check-shots.mjs`. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';

const SIZES = { '6.3': [1206, 2622], '6.9': [1320, 2868] };
const root = new URL('../store/screenshots/', import.meta.url).pathname;
let bad = 0;
const fail = (m) => { bad++; console.error(m); };
for (const lang of ['tr'])
  for (const [size, [w, h]] of Object.entries(SIZES)) {
    const dir = `${root}${lang}/${size}`;
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(png|jpe?g)$/.test(f)).sort() : [];
    if (!files.length || files.length > 10) fail(`${lang}/${size}: ${files.length} görüntü`);
    for (const f of files) {
      const m = await sharp(`${dir}/${f}`).metadata();
      if (m.width !== w || m.height !== h) fail(`${lang}/${size}/${f}: ${m.width}x${m.height}, beklenen ${w}x${h}`);
      if (m.hasAlpha) fail(`${lang}/${size}/${f}: saydamlık kanalı var`);
    }
    if (files.length) console.log(`${lang}/${size}: ${files.join(', ')}`);
  }
const { screens } = JSON.parse(readFileSync(new URL('../store/screenshots.json', import.meta.url), 'utf8'));
const want = screens.map((s, i) => `${String(i + 1).padStart(2, '0')}-${s.id}.png`).join();
for (const size of Object.keys(SIZES)) {
  const have = existsSync(`${root}tr/${size}`) ? readdirSync(`${root}tr/${size}`).filter((f) => f.endsWith('.png')).sort().join() : '';
  if (have !== want) fail(`tr/${size}: dosyalar screenshots.json sırasıyla aynı değil`);
}
// Apple'ın ölçüleri: ürün sayfasının tepesi 21:9, arama sonucu 3:2. İkisi de saydamlık olmadan.
for (const [f, w, h] of [['baslik', 3840, 1646], ['arama', 3840, 2560]]) {
  const m = await sharp(new URL(`../store/banner/${f}.png`, import.meta.url).pathname).metadata();
  if (m.width !== w || m.height !== h || m.hasAlpha) fail(`banner/${f}.png: ${m.width}x${m.height}${m.hasAlpha ? ', saydam' : ''}, beklenen ${w}x${h}`);
}
console.log(bad ? `${bad} sorun var.` : 'Görseller yüklenebilir.');
process.exit(bad ? 1 : 0);
