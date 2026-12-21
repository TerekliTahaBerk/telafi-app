import { type MathSvg, splitMath } from '@telafi/shared';
import { plain } from './plain';

export type Atom = { text: string } | { svg: MathSvg; display: boolean };
export type Flow = ({ word: Atom[] } | { break: true })[];

/**
 * Metni sözcüklere böler; formül ile ona bitişik noktalama ayrılmaz.
 * Çizimi olmayan formül (çevrimdışı düzeltme gibi) düz yazıyla gösterilir.
 */
export function mathFlow(text: string, math: Record<string, MathSvg>): Flow {
  const out: Flow = [];
  let word: Atom[] = [];
  const end = () => { if (word.length) out.push({ word }); word = []; };
  for (const s of splitMath(text)) {
    if (s.type === 'math') {
      const svg = math[s.display ? `$$${s.value}` : s.value];
      if (s.display) { end(); out.push({ break: true }); }
      word.push(svg ? { svg, display: s.display } : { text: plain(`$${s.value}$`) });
      if (s.display) { end(); out.push({ break: true }); }
      continue;
    }
    for (const part of s.value.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { end(); if (part.includes('\n')) out.push({ break: true }); } else word.push({ text: part });
    }
  }
  end();
  return out.filter((x, i) => !('break' in x) || (i > 0 && i < out.length - 1 && !('break' in out[i - 1]!)));
}
