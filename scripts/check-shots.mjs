/** Mağaza ekran görüntülerinin boyutunu, biçimini ve saydamlığını denetler: `node scripts/check-shots.mjs`. */
import { existsSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const SIZES = { '6.3': [1206, 2622], '6.9': [1320, 2868] };
const root = new URL('../store/screenshots/', import.meta.url).pathname;
let bad = 0;
const fail = (m) => { bad++; console.error(m); };
for (const lang of ['tr', 'en', 'de', 'ar', 'ru'])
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
console.log(bad ? `${bad} sorun var.` : 'Ekran görüntüleri yüklenebilir.');
process.exit(bad ? 1 : 0);
