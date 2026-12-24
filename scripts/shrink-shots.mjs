/** 6,3 inç mağaza setini 6,9 inç setten üretir (1320x2868 → 1206x2622): `node scripts/shrink-shots.mjs`. 6.3 klasörleri commit edilmez. */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import sharp from 'sharp';

const root = new URL('../store/screenshots/', import.meta.url).pathname;
for (const lang of ['tr']) {
  const from = `${root}${lang}/6.9`, to = `${root}${lang}/6.3`;
  if (!existsSync(from)) continue;
  rmSync(to, { recursive: true, force: true }); // bütünüyle üretilen klasör; adı değişen eski görüntü kalmasın
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from).filter((x) => x.endsWith('.png')))
    await sharp(`${from}/${f}`).resize(1206, 2622, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().png().toFile(`${to}/${f}`);
}
