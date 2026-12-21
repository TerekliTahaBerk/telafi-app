export type Line = { x: number; y: number; width: number; height: number; text?: string };

/** Bölünen satırın ölçüsüne sondaki boşluk da girer; bir boşluk yaklaşık bu kadar em. */
const SPACE = 0.24;

export const MARK_PAD = 4;

/** Ölçülen satırlardan vurgu kutuları: yazı boyunun 1,2 katı ile üstte ve altta 2 birim, satırda ortalı. Boy verilmezse satırın kendisi. */
export const markRects = (lines: Line[], size?: number) =>
  lines.filter((l) => l.width > 0).map((l) => {
    const height = size ? size * 1.2 + 4 : l.height;
    const space = size && /\s$/.test(l.text ?? '') ? size * SPACE : 0;
    return { left: l.x, top: l.y + (l.height - height) / 2, width: l.width - space + MARK_PAD * 2, height };
  });

/** Yan yana dizilen kelimeleri satırlara toplar: x geri dönünce yeni satır başlar. */
export function linesOf(words: Line[]): Line[] {
  const lines: Line[] = [];
  let last = -1;
  for (const w of words) {
    const line = lines.at(-1);
    if (!line || w.x <= last) lines.push({ ...w });
    else {
      const top = Math.min(line.y, w.y);
      const bottom = Math.max(line.y + line.height, w.y + w.height);
      Object.assign(line, { y: top, height: bottom - top, width: w.x + w.width - line.x });
    }
    last = w.x;
  }
  return lines;
}
