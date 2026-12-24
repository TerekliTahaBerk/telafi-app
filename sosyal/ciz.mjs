/** Sosyal medya karelerini png olarak çizer: `node sosyal/ciz.mjs [ad…]`. Ad verilmezse hepsi. */
import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { posts, profile } from './kareler.mjs';
import { guide } from './kilavuz.mjs';
import { plan } from './plan.mjs';

const here = new URL('./', import.meta.url), root = new URL('../', here);
const face = (family, weight, p) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(${pathToFileURL(new URL(`node_modules/@expo-google-fonts/${p}.ttf`, root).pathname).href})}`;
const CSS = face('Bricolage Grotesque', 700, 'bricolage-grotesque/700Bold/BricolageGrotesque_700Bold') + face('Figtree', 600, 'figtree/600SemiBold/Figtree_600SemiBold') + face('STIX Two Text', 400, 'stix-two-text/400Regular/STIXTwoText_400Regular') + face('STIX Two Text', 700, 'stix-two-text/700Bold/STIXTwoText_700Bold') + 'body{margin:0}';
const img = (name) => new URL(`store/gorsel/ekran/${name}.png`, root).href;

const only = process.argv.slice(2), post = (id) => new URL(`gonderi/${id}.png`, here).href, still = (id) => new URL(`plan/kare/${id}.jpg`, here).href, jobs = [...posts(img), ...profile(), ...guide(post).map((b) => ({ ...b, dir: 'kilavuz' })), ...plan(still).map((b) => ({ ...b, dir: 'plan' }))].filter((b) => !only.length || only.includes(b.id));
const browser = await puppeteer.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--allow-file-access-from-files'] });
for (const d of ['gonderi/', 'kilavuz/', 'plan/']) mkdirSync(new URL(d, here), { recursive: true });
for (const b of jobs) {
  const tmp = new URL(`.${b.id}.html`, here), page = await browser.newPage();
  writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><div style="position:relative;overflow:hidden;width:${b.w}px;height:${b.h}px;background:${b.bg}">${b.html}</div>`);
  await page.setViewport({ width: b.w, height: b.h });
  await page.goto(tmp.href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sharp(await page.screenshot({ type: 'png' })).removeAlpha().png({ compressionLevel: 9 }).toFile(new URL(`${b.dir ?? 'gonderi'}/${b.id}.png`, here).pathname);
  await page.close(); unlinkSync(tmp);
}
await browser.close();
console.log(`${jobs.length} kare çizildi`);
