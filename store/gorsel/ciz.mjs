/**
 * Mağaza görsellerini çizer: `node store/gorsel/ciz.mjs [ad…]`. Ad verilmezse hepsi.
 * Ekranlar `ekran/` içindeki gerçek simülatör çekimleri; başlıklar `store/screenshots.json` içinden gelir.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const here = new URL('./', import.meta.url), root = new URL('../../', here);
const font = (p) => pathToFileURL(new URL(`node_modules/@expo-google-fonts/${p}.ttf`, root).pathname).href;
const shot = (name) => new URL(`ekran/${name}.png`, here).href;
const { screens, banners } = JSON.parse(readFileSync(new URL('../screenshots.json', here), 'utf8'));

// Uygulamanın kendi renkleri (apps/mobile/src/lib/palette.ts).
const R = { blue: '#2743D6', navy: '#16204A', red: '#D3284A', yellow: '#FFE55A', light: '#FFD75E', pink: '#FDF1F3', rose: '#F6D3DA', paper: '#F7F5F0', night: '#0B0D13', tint: '#DDE4FF', off: '#2C3449' };

const CSS = `
@font-face { font-family: Baslik; src: url(${font('bricolage-grotesque/700Bold/BricolageGrotesque_700Bold')}); }
@font-face { font-family: Metin; font-weight: 600; src: url(${font('figtree/600SemiBold/Figtree_600SemiBold')}); }
@font-face { font-family: Soru; font-weight: 400; src: url(${font('stix-two-text/400Regular/STIXTwoText_400Regular')}); }
@font-face { font-family: Soru; font-weight: 700; src: url(${font('stix-two-text/700Bold/STIXTwoText_700Bold')}); }
* { box-sizing: border-box; margin: 0; }
body { position: relative; overflow: hidden; }
h1 { position: absolute; font: 700 var(--size)/1.02 Baslik; letter-spacing: -0.022em; white-space: pre; }
.dot { display: inline-block; width: 0.44em; height: 0.44em; border-radius: 50%; margin-left: 0.13em; vertical-align: -0.01em; }
.phone { position: absolute; border-radius: calc(var(--w) * 0.158); background: #05060b; padding: calc(var(--w) * 0.021); width: var(--w); }
.phone::before { content: ''; position: absolute; inset: calc(var(--w) * -0.005); border-radius: inherit; background: linear-gradient(135deg, #5a6078, #262b3f 22%, #171b2b 60%, #454b63); z-index: -1; }
.phone { isolation: isolate; }
.phone img { display: block; width: 100%; border-radius: calc(var(--w) * 0.137); }
`;

/** Başlığın noktası bir optik yuvarlak: yanlışken açık, telafi edildikçe dolu. */
const dot = (style) => `<span class="dot" style="${style}"></span>`;
const ring = (color) => dot(`border:0.095em solid ${color}`);
const full = (color, more = '') => dot(`background:${color};${more}`);
const head = (text, mark, color, { x = 92, y = 132, size = 162 } = {}) => `<h1 style="left:${x}px;top:${y}px;--size:${size}px;color:${color}">${text}${mark}</h1>`;
const phone = (name, w, x, y, { turn = 0, shadow = 'rgba(12,18,52,0.32)' } = {}) =>
  `<div class="phone" style="--w:${w}px;left:${x}px;top:${y}px;rotate:${turn}deg;box-shadow:0 ${w * 0.05}px ${w * 0.1}px ${shadow}"><img src="${shot(name)}"></div>`;

/** Ekrandaki bir parçayı yerinden kaldırır: `r` ekran pikseli olarak [x, y, en, boy, köşe], `k` büyütme. */
const lift = (name, [x, y, w, h, radius], w0, x0, y0, k, { shadow = 'rgba(12,18,52,0.3)', dy = 0 } = {}) => {
  const pad = w0 * 0.021, s = (w0 - 2 * pad) / 1320, cx = x0 + pad + (x + w / 2) * s, cy = y0 + pad + (y + h / 2) * s + dy, z = s * k;
  return `<div style="position:absolute;left:${cx - (w * z) / 2}px;top:${cy - (h * z) / 2}px;width:${w * z}px;height:${h * z}px;border-radius:${radius * z}px;overflow:hidden;box-shadow:0 26px 70px ${shadow}"><img src="${shot(name)}" style="position:absolute;width:${1320 * z}px;left:${-x * z}px;top:${-y * z}px"></div>`;
};

const frac = `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;font-size:.62em;line-height:1.02;margin:0 .12em"><span>1</span><span style="border-top:.06em solid;padding:0 .14em">3</span></span>`;
/** Deneme sayfası. Soruları biz yazdık; D şıkkı işaretlenmiş, sonra yanlış çıkmış. */
const exam = (scale, x, y, turn) => `
<div style="position:absolute;left:${x}px;top:${y}px;width:1240px;height:2600px;background:#fff;box-shadow:0 30px 80px rgba(30,24,10,.16),0 4px 14px rgba(30,24,10,.1);transform-origin:0 0;transform:rotate(${turn}deg) scale(${scale});font:400 53px/1.44 Soru;color:#1c2036">
  <div style="position:absolute;left:162px;right:130px;top:46px;display:flex;justify-content:space-between;font:600 30px Metin;color:#8b90a8"><span>Deneme, TYT Matematik</span><span>12</span></div>
  <div style="position:absolute;left:162px;right:130px;top:96px;height:3px;background:#d9dcea"></div>
  <div style="position:absolute;left:162px;top:152px;width:960px"><b style="position:absolute;left:0">7.</b>
    <div style="margin-left:92px">Bir top kumaşın önce ${frac}’ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?</div>
    <div style="display:flex;justify-content:space-between;margin-top:40px;width:900px">${['A) 24', 'B) 30', 'C) 36', 'D) 42', 'E) 48'].map((s) => `<span>${s}</span>`).join('')}</div></div>
  <svg width="1240" height="1500" style="position:absolute;inset:0;overflow:visible" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#2b46c9" stroke-width="7" d="M 728 538 C 746 494 888 486 902 532 C 914 584 746 604 722 556 C 714 528 776 500 850 504"/>
    <path stroke="${R.red}" stroke-width="14" d="M 736 484 C 788 518 846 568 906 614 M 914 478 C 856 522 788 572 726 622"/></svg>
</div>`;

const W = 1320, H = 2868;
const FRAMES = {
  kamera: (t) => ({ bg: R.paper, html: exam(1.2, -110, 604, -2) + head(t, ring(R.red), R.navy, { size: 224, y: 96 }) + phone('kamera', 1040, 140, 1410) }),
  okundu: (t) => ({ bg: R.yellow, html: head(t, ring(R.red), R.navy) + phone('okundu', 1000, 160, 620, { shadow: 'rgba(92,72,0,0.34)' }) + lift('okundu', [61, 528, 1198, 556, 76], 1000, 160, 620, 1.24, { shadow: 'rgba(92,72,0,0.38)', dy: 4 }) }),
  takvim: (t) => ({ bg: R.blue, html: head(t, ring('#fff'), '#fff') + phone('eklendi', 1240, 40, 780, { shadow: 'rgba(8,14,64,0.5)' }) }),
  tekrar: (t) => ({ bg: R.rose, html: head(t, full(R.navy), R.navy) + phone('dogru', 1000, 160, 620, { shadow: 'rgba(120,24,48,0.26)' }) + lift('dogru', [35, 2300, 1250, 532, 96], 1000, 160, 620, 1.2, { shadow: 'rgba(120,24,48,0.34)', dy: -40 }) }),
  defter: (t) => ({ bg: R.tint, html: head(t, full(R.navy), R.navy) + phone('defter', 1000, 160, 620, { shadow: 'rgba(22,32,74,0.26)' }) }),
  icgoru: (t) => ({ bg: R.navy, html: head(t, full(R.yellow), '#fff') + phone('icgoru', 1000, 160, 620, { shadow: 'rgba(0,0,0,0.5)' }) }),
  pdf: (t) => ({ bg: R.red, html: sheet('kitapcik-2', 1000, 340, 790, 7) + sheet('kitapcik-1', 1120, 60, 640, -4) + head(t, full('#fff'), '#fff') + phone('pdf', 800, 460, 1500, { shadow: 'rgba(70,0,18,0.5)' }) }),
  karanlik: (t) => ({ bg: R.night, html: head(t, full(R.light, 'box-shadow:0 0 .35em rgba(255,213,102,.75),0 0 1em rgba(255,213,102,.4)'), '#F5F6FA') + phone('karanlik', 1000, 160, 620, { shadow: 'rgba(0,0,0,0)' }) }),
};
function sheet(name, w, x, y, turn) {
  return `<img src="${shot(name)}" style="position:absolute;width:${w}px;left:${x}px;top:${y}px;rotate:${turn}deg;box-shadow:0 40px 90px rgba(70,0,18,.4)">`;
}

/** Optik form: her satır bir soru, her yuvarlak bir şık. `skip` içindeki yerler boş kalır, yazı oraya oturur. */
const form = ([w, h], { d, gap, x0, y0, color, skip }) => {
  const step = d + gap, out = [], first = (o) => o - Math.ceil((o + d) / step) * step;
  for (let y = first(y0); y < h; y += step) for (let x = first(x0); x < w; x += step) {
    const col = Math.round((x - x0) / step), row = Math.round((y - y0) / step);
    if (!skip(col, row)) out.push(bubble('ABCDE'[((col % 5) + 5) % 5], x, y, d, `border:${d * 0.042}px solid ${color};color:${color}`));
  }
  return out.join('');
};
const bubble = (key, x, y, d, style) => `<span style="position:absolute;left:${x}px;top:${y}px;width:${d}px;height:${d}px;border-radius:50%;display:grid;place-items:center;font:600 ${d * 0.43}px Metin;${style}">${key}</span>`;
/** Cevap satırı: D işaretlenmiş ve yanlış, doğrusu C. */
const answers = (x0, y, d, gap) =>
  [...'ABCDE'].map((k, i) => bubble(k, x0 + i * (d + gap), y, d, k === 'C' ? `background:${R.yellow};color:${R.navy}` : k === 'D' ? `background:#fff;color:${R.navy}` : `border:${d * 0.05}px solid #fff;color:#fff`)).join('') +
  `<svg style="position:absolute;left:${x0 + 3 * (d + gap)}px;top:${y}px;overflow:visible" width="${d}" height="${d}" viewBox="0 0 286 286" fill="none" stroke="${R.red}" stroke-width="32" stroke-linecap="round"><path d="M 26 34 C 96 92 182 178 262 250 M 258 24 C 184 92 104 172 22 258"/></svg>`;

const FAINT = 'rgba(255,255,255,.16)';
const BANNERS = {
  // Güvenli alan Apple'ın ölçüsü: her cihazda görünen orta bölüm [x, y, en, boy].
  baslik: { size: [3840, 1646], safe: [1097, 493, 1646, 661], draw: (t, size) => {
    const d = 286, gap = 54, x0 = 1097, y0 = 858;
    return { bg: R.blue, html: form(size, { d, gap, x0, y0, color: FAINT, skip: (c, r) => (r === 0 || r === -1) && c >= 0 && c < 5 }) + answers(x0, y0, d, gap) + `<h1 style="left:0;width:${size[0]}px;text-align:center;top:576px;--size:153px;color:#fff">${t}</h1>` };
  } },
  arama: { size: [3840, 2560], safe: [836, 765, 2168, 1030], draw: (t, size) => {
    const d = 286, gap = 54;
    return { bg: R.blue, html: form(size, { d, gap, x0: 836, y0: 1137, color: FAINT, skip: (c, r) => c >= 0 && c < 4 && r >= -1 && r <= 1 }) + head(t, full(R.yellow), '#fff', { x: 836, y: 904, size: 244 }) + phone('kamera', 1010, 1994, 560, { shadow: 'rgba(8,14,64,.55)' }) };
  } },
};

const jobs = [
  ...screens.map((s, i) => ({ name: s.id, w: W, h: H, out: `screenshots/tr/6.9/${String(i + 1).padStart(2, '0')}-${s.id}.png`, ...FRAMES[s.id](s.lines.join('\n')) })),
  ...banners.map((b) => ({ name: b.id, w: BANNERS[b.id].size[0], h: BANNERS[b.id].size[1], safe: BANNERS[b.id].safe, out: `banner/${b.id}.png`, ...BANNERS[b.id].draw(b.lines.join('\n'), BANNERS[b.id].size) })),
];
const only = process.argv.slice(2), browser = await puppeteer.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--allow-file-access-from-files'] });
mkdirSync(new URL('../banner/', here), { recursive: true });
const { writeFileSync, unlinkSync } = await import('node:fs');
for (const j of jobs.filter((x) => !only.length || only.includes(x.name))) {
  const tmp = new URL(`.${j.name}.html`, here);
  writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body style="width:${j.w}px;height:${j.h}px;background:${j.bg}">${j.html}`);
  const page = await browser.newPage();
  await page.setViewport({ width: j.w, height: j.h });
  await page.goto(tmp.href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sharp(await page.screenshot({ type: 'png' })).removeAlpha().png({ compressionLevel: 9 }).toFile(new URL(`../${j.out}`, here).pathname);
  await page.close(); unlinkSync(tmp); console.log(j.out);
}
await browser.close();
