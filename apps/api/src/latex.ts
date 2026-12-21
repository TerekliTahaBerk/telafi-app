import { type MathSvg, splitMath } from '@telafi/shared';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import 'mathjax-full/js/input/tex/ams/AmsConfiguration.js';
import 'mathjax-full/js/input/tex/base/BaseConfiguration.js';
import 'mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js';
import 'mathjax-full/js/input/tex/cancel/CancelConfiguration.js';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { SVG } from 'mathjax-full/js/output/svg.js';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
// Bağlantı ve stil üreten paketler (\href, \style, \class) bilerek yok.
const doc = mathjax.document('', {
  InputJax: new TeX({ packages: ['base', 'ams', 'boldsymbol', 'cancel'] }),
  OutputJax: new SVG({ fontCache: 'none' }),
});

/** Çizilemeyen ifadede null; uygulama o parçayı düz metin gösterir. */
export function renderLatex(latex: string, display = false): MathSvg | null {
  if (latex.length > 2000) return null;
  let html: string;
  try {
    html = adaptor.innerHTML(doc.convert(latex, { display }));
  } catch {
    return null;
  }
  if (html.includes('data-mjx-error')) return null;
  const vb = html.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
  if (!vb) return null;
  const [y, w, h] = [Number(vb[2]), Number(vb[3]), Number(vb[4])];
  if (!w || !h) return null;
  const svg = html
    .replace(/ (?:data-[\w-]+|role|focusable|style|title)="[^"]*"/g, '')
    .replace(/<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb[0].slice(9, -1)}">`);
  const em = (n: number) => Math.round(n) / 1000;
  return { svg, width: em(w), height: em(h), depth: em(h + y) };
}

/** Anahtar, metindeki LaTeX parçasının kendisi; ayrı satırdakiler `$$` önekiyle. */
export function renderMath(texts: string[]): Record<string, MathSvg> {
  const out: Record<string, MathSvg> = {};
  for (const s of texts.flatMap(splitMath)) {
    if (s.type !== 'math') continue;
    const key = s.display ? `$$${s.value}` : s.value;
    if (key in out) continue;
    const r = renderLatex(s.value, s.display);
    if (r) out[key] = r;
  }
  return out;
}
