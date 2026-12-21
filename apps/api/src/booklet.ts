import { readFile } from 'node:fs/promises';
import { findTopic, type Locale, type MathSvg, type Option, splitMath, subjectLabel } from '@telafi/shared';
import puppeteer from 'puppeteer-core';
import { env, isProd } from './env.ts';
import { attrs, esc } from './html.ts';
import { t } from './texts.ts';

export type BookletQuestion = {
  topicId: string; text: string; options: Option[]; math: Record<string, MathSvg>; correct: string;
  /** text: dizilmiş metin. figure: metin ve kırpılmış şekil. photo: yalnızca temizlenmiş fotoğraf. */
  mode: 'text' | 'figure' | 'photo'; image: Buffer | null;
};
export type Booklet = { locale: Locale; questions: BookletQuestion[]; answerKey: boolean; workSpace: boolean };

const FONTS = [
  ['Bricolage Grotesque', 700, 'BricolageGrotesque_700Bold'], ['Figtree', 400, 'Figtree_400Regular'], ['Figtree', 600, 'Figtree_600SemiBold'],
  ['Figtree', 700, 'Figtree_700Bold'], ['STIX Two Text', 400, 'STIXTwoText_400Regular'], ['STIX Two Text', 700, 'STIXTwoText_700Bold'],
] as const;
let fontCss: Promise<string> | undefined;
export const fonts = () => (fontCss ??= Promise.all(FONTS.map(async ([family, weight, file]) => {
  const data = (await readFile(new URL(`../fonts/${file}.ttf`, import.meta.url))).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/ttf;base64,${data}) format('truetype')}`;
})).then((l) => l.join('\n')));

export const rich = (s: string, math: Record<string, MathSvg>) => splitMath(s).map((p) => {
  if (p.type === 'text') return esc(p.value).replace(/\n/g, '<br>');
  const m = math[p.display ? `$$${p.value}` : p.value];
  if (!m) return esc(p.value);
  const svg = m.svg.replace('<svg ', `<svg style="width:${m.width}em;height:${m.height}em;vertical-align:-${m.depth}em" `);
  return p.display ? `<span class="d">${svg}</span>` : svg;
}).join('');

const CSS = `@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{width:794px;background:#fff;color:#16204A;font:15px/1.45 Figtree,'Noto Sans','Noto Sans Arabic',sans-serif;-webkit-print-color-adjust:exact}
.page{width:794px;height:1122px;padding:52px 52px 28px;display:flex;flex-direction:column;overflow:hidden;break-after:page}.page:last-child{break-after:auto}
header{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding-bottom:14px;border-bottom:2px solid #16204A}
h1{font:700 30px/1 'Bricolage Grotesque','Noto Sans','Noto Sans Arabic',sans-serif;letter-spacing:-.02em;white-space:nowrap}
.cols{flex:1;min-height:0;margin:22px 0 16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:36px}.cols.wide{grid-template-columns:minmax(0,1fr)}
.cols>div{display:flex;flex-direction:column;gap:20px;min-height:0;overflow:hidden}
h2{padding:7px 10px;background:#FDF1F3;border-top:1px solid #EFB6C1;border-bottom:1px solid #EFB6C1;font:700 15px/1.45 Figtree,'Noto Sans',sans-serif;flex:none}
.q{flex:none;direction:ltr;text-align:left;display:flex;flex-direction:column;gap:14px;font:17px/1.45 'STIX Two Text','Noto Serif',serif}
.space .q{flex:1 0 auto;padding-bottom:120px}
.q svg{display:inline-block;overflow:visible}.d{display:block;margin:6px 0;text-align:center}
.q img{align-self:center;max-width:100%;max-height:420px}.q.photo img{max-height:900px;width:100%;object-fit:contain;object-position:left top}
.opts{display:grid;gap:8px 12px;font-size:16px}.opts.row{display:flex;justify-content:space-between;gap:10px;white-space:nowrap}.opts.two{grid-template-columns:1fr 1fr}.opts.two>span{white-space:nowrap}
.opts>span{display:flex;gap:6px;align-items:baseline;min-width:0}.opts i{flex:none;width:21px;height:21px;border:1.5px solid #D3284A;border-radius:50%;display:flex;align-items:center;justify-content:center;align-self:flex-start;margin-top:1px;font:600 11px/1 Figtree,sans-serif;color:#B51F3D}
.a{display:grid;grid-template-columns:repeat(5,1fr);gap:8px 6px;flex:none;direction:ltr;font-weight:600}.a b{color:#5A648A;font-weight:400}
footer{display:flex;justify-content:space-between;font-size:14px;color:#5A648A}
#pool{position:absolute;left:0;top:0;width:327px;visibility:hidden}`;

export async function bookletHtml(b: Booklet) {
  const l = b.locale;
  const groups = new Map<string, { q: BookletQuestion; n: number }[]>();
  // Aynı dersin konuları yan yana gelsin; konu içinde sıra korunur.
  const order = [...new Set(b.questions.map((q) => q.topicId))].sort((x, y) => {
    const [p, r] = [findTopic(x), findTopic(y)];
    return `${p?.section.id}/${p?.subject.id}`.localeCompare(`${r?.section.id}/${r?.subject.id}`);
  });
  let n = 0;
  for (const id of order) groups.set(id, b.questions.filter((q) => q.topicId === id).map((q) => ({ q, n: ++n })));
  const labels = [...new Set(order.map((id) => { const p = findTopic(id); return p ? subjectLabel(p) : ''; }).filter(Boolean))];
  const exams = [...new Set(order.map((id) => findTopic(id)?.exam ?? '').filter(Boolean))];
  const about = `${labels.length <= 2 ? labels.join(', ') : exams.join(', ')}`;
  const topic = (id: string) => `<h2><bdi lang="tr">${esc(findTopic(id)?.topic.name ?? '')}</bdi></h2>`;
  const question = ({ q, n: no }: { q: BookletQuestion; n: number }) => {
    const img = q.image ? `<img alt="" src="data:image/png;base64,${q.image.toString('base64')}">` : '';
    if (q.mode === 'photo' && img) return `<div class="q photo" lang="tr"><b>${no}.</b>${img}</div>`;
    return `<div class="q" lang="tr"><p><b>${no}.</b> ${rich(q.text, q.math)}</p>${img}<div class="opts">${q.options.map((o) => `<span><i>${o.letter}</i><span>${rich(o.text, q.math)}</span></span>`).join('')}</div></div>`;
  };
  const list = [...groups];
  return `<!doctype html><html ${attrs(l)}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<title>${esc(t(l, 'booklet.title'))}</title><style>${await fonts()}\n${CSS}</style></head><body class="${b.workSpace ? 'space' : ''}">
<template id="shell"><section class="page"><header><h1>${esc(t(l, 'booklet.title'))}</h1><span><bdi lang="tr">${esc(about)}</bdi>, ${esc(t(l, 'pdf.count', { n: b.questions.length }))}</span></header>
<div class="cols"><div></div><div></div></div>
<footer><span>${b.answerKey ? esc(t(l, 'booklet.last')) : ''}</span><span class="no">${esc(t(l, 'booklet.page', { n: '{n}' }))}</span></footer></section></template>
<div id="pages"></div><div id="pool">${list.map(([id, qs]) => `<div class="group">${topic(id)}${qs.map(question).join('')}</div>`).join('')}
${b.answerKey ? list.map(([id, qs], i) => `<div class="answers">${i ? topic(id) : `<div>${`<h2 style="background:none;border:0;padding:0 0 14px;font-size:20px">${esc(t(l, 'booklet.answers'))}</h2>`}${topic(id)}</div>`}<div class="a">${qs.map(({ q, n: no }) => `<span><b>${no}.</b> ${esc(q.correct)}</span>`).join('')}</div></div>`).join('') : ''}</div></body></html>`;
}

let script: Promise<string> | undefined;
export async function renderPdf(html: string): Promise<{ pdf: Buffer; pages: number }> {
  if (!env.CHROMIUM_PATH) throw new Error('CHROMIUM_PATH yok');
  script ??= readFile(new URL('./booklet-client.js', import.meta.url), 'utf8');
  const browser = await puppeteer.launch({
    executablePath: env.CHROMIUM_PATH, headless: true, timeout: 30_000,
    // Kapta kullanıcı ad alanı kapalı olduğu için kum havuzu açılamıyor. İçerik bizim kaçışlı şablonumuz, ağ da kapalı.
    args: [...(isProd || process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : []), '--disable-gpu', '--font-render-hinting=none'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 794, height: 1122 });
    await page.setRequestInterception(true);
    page.on('request', (r) => void (/^(data|about):/.test(r.url()) ? r.continue() : r.abort()));
    await page.setContent(html, { waitUntil: 'load', timeout: 60_000 });
    await page.evaluate('document.fonts.ready.then(() => true)');
    const pages = Number(await page.evaluate(await script));
    return { pdf: Buffer.from(await page.pdf({ preferCSSPageSize: true, printBackground: true, timeout: 60_000 })), pages };
  } finally {
    await browser.close();
  }
}
