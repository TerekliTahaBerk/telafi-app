import { type MathSvg, splitMath } from '@telafi/shared';
import { plain } from './plain';

/** `unsure`: okurken emin olunmayan yer. */
export type Atom = ({ text: string } | { svg: MathSvg; display: boolean }) & { unsure?: true };
export type Flow = ({ word: Atom[] } | { break: true })[];

type Span = [from: number, to: number];
/** Emin olunmayan parçaların metindeki yerleri, baştan sona ve çakışmadan. */
function spansOf(text: string, unsure: string[]): Span[] {
  const found = unsure.filter(Boolean).map((u) => ({ from: text.indexOf(u), to: text.indexOf(u) + u.length })).filter((s) => s.from >= 0);
  const spans: Span[] = [];
  for (const s of found.sort((a, b) => a.from - b.from)) if (s.from >= (spans.at(-1)?.[1] ?? 0)) spans.push([s.from, s.to]);
  return spans;
}

/** Sözcüğün emin olunmayan yerlerle kesişen bölümleri ayrı parça olur. */
function cut(text: string, from: number, to: number, spans: Span[]): Atom[] {
  const atoms: Atom[] = [];
  let at = from;
  for (const [a, b] of spans) {
    const start = Math.max(a, at);
    const stop = Math.min(b, to);
    if (start >= stop) continue;
    if (start > at) atoms.push({ text: text.slice(at, start) });
    atoms.push({ text: text.slice(start, stop), unsure: true });
    at = stop;
  }
  if (at < to) atoms.push({ text: text.slice(at, to) });
  return atoms;
}

/**
 * Metni sözcüklere böler; formül ile ona bitişik noktalama ayrılmaz.
 * Çizimi olmayan formül (çevrimdışı düzeltme gibi) düz yazıyla gösterilir.
 */
export function mathFlow(text: string, math: Record<string, MathSvg>, unsure: string[] = []): Flow {
  const spans = spansOf(text, unsure);
  const out: Flow = [];
  let word: Atom[] = [];
  let at = 0;
  const end = () => { if (word.length) out.push({ word }); word = []; };
  for (const s of splitMath(text)) {
    if (s.type === 'math') {
      const mark = s.display ? '$$' : '$';
      const from = text.indexOf(`${mark}${s.value}${mark}`, at);
      const to = from + s.value.length + 2 * mark.length;
      const svg = math[s.display ? `$$${s.value}` : s.value];
      const atom: Atom = svg ? { svg, display: s.display } : { text: plain(`$${s.value}$`) };
      if (spans.some(([a, b]) => a < to && b > from)) atom.unsure = true;
      if (s.display) { end(); out.push({ break: true }); }
      word.push(atom);
      if (s.display) { end(); out.push({ break: true }); }
      if (from >= 0) at = to;
      continue;
    }
    for (const part of s.value.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { end(); if (part.includes('\n')) out.push({ break: true }); } else word.push(...cut(text, at, at + part.length, spans));
      at += part.length;
    }
  }
  end();
  return out.filter((x, i) => !('break' in x) || (i > 0 && i < out.length - 1 && !('break' in out[i - 1]!)));
}

/** Formülsüz akış, tek yazı olarak dizilsin diye birleştirilir; iki emin olunmayan sözcüğün arası da işaretli kalır. */
export function runs(flow: Flow): { text: string; unsure: boolean }[] {
  const out: { text: string; unsure: boolean }[] = [];
  const add = (text: string, unsure: boolean) => {
    const last = out.at(-1);
    if (last?.unsure === unsure) last.text += text;
    else out.push({ text, unsure });
  };
  flow.forEach((x, i) => {
    if ('break' in x) return add('\n', false);
    const before = flow[i - 1];
    if (before && 'word' in before) add(' ', !!before.word.at(-1)?.unsure && !!x.word[0]?.unsure);
    for (const a of x.word) if ('text' in a) add(a.text, !!a.unsure);
  });
  return out;
}
