import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PALETTE, type ColorName } from './palette';

const SRC = fileURLToPath(new URL('..', import.meta.url));
type Rgb = [number, number, number, number];

function parse(color: string): Rgb {
  const hex = /^#([0-9A-F]{6})$/i.exec(color)?.[1];
  if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(1) as Rgb;
  const parts = /^rgba\(([^)]+)\)$/.exec(color)?.[1]?.split(',').map(Number);
  if (parts?.length === 4 && parts.every(Number.isFinite)) return parts as Rgb;
  throw new Error(`Okunamayan renk: ${color}`);
}
/** Yarı saydam renk, altındakinin üstüne boyanınca görünen renk. */
const over = (top: Rgb, under: Rgb): Rgb => [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3])).concat(1) as Rgb;
function light([r, g, b]: Rgb) {
  const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}
function contrast(text: Rgb, back: Rgb) {
  const [a, b] = [light(text), light(back)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Yazı rengi ve üstünde durduğu zeminler. Yeni bir eşleşme kullanan ekran onu buraya da yazar. */
const PAIRS: [ColorName, ColorName[]][] = [
  ['text', ['ground', 'card', 'chosen', 'knob', 'sheet', 'field', 'open', 'dangerCard']],
  ['body', ['ground', 'card', 'sheet']],
  ['soft', ['ground', 'card', 'chosen', 'sheet', 'field', 'navBack']],
  ['link', ['ground', 'card', 'sheet']],
  ['onText', ['text']],
  ['onMade', ['made']],
  ['onAccent', ['accent', 'danger']],
  ['onCount', ['count']],
  ['onWrong', ['wrong']],
  ['wrong', ['ground', 'card', 'field']],
  ['dangerText', ['ground', 'card', 'dangerCard']],
  ['added', ['card']],
  ['fixed', ['card']],
  ['navOn', ['navChosen']],
  ['ink', ['paper', 'marker']],
  ['onMarker', ['marker']],
  ['onPhoto', ['photo']],
  ['paperHead', ['paper']],
  ['doubtText', ['doubt']],
  ['onCamera', ['camera', 'glass']],
  ['splashText', ['splash']],
];

describe('renkler', () => {
  for (const theme of ['light', 'dark'] as const) {
    it(`${theme === 'light' ? 'açık' : 'karanlık'} temada her yazı zemininde en az 4,5 kontrast verir`, () => {
      const ground = parse(PALETTE.ground[theme]);
      const low = PAIRS.flatMap(([text, backs]) => backs.map((back) => {
        const under = over(parse(PALETTE[back][theme]), ground);
        return { text, back, ratio: Math.round(contrast(over(parse(PALETTE[text][theme]), under), under) * 100) / 100 };
      })).filter((x) => x.ratio < 4.5);
      expect(low).toEqual([]);
    });
  }

  it('bütün renkler iki temada da okunabilir yazılmıştır', () => {
    for (const { light: a, dark: b } of Object.values(PALETTE)) { parse(a); parse(b); }
  });

  // Reanimated iki temalı rengi canlandıramaz, ekranı düşürür. Renk değişimi üst üste duran iki katmanın saydamlığıyla yapılır.
  it('hiçbir animasyon renk canlandırmaz', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx$/.test(f));
    const found = files.flatMap((f) => readFileSync(join(SRC, f), 'utf8').split('\n')
      .flatMap((line, i) => (/transitionProperty:[^}]*(color|'all')|'\d+%': *\{[^}]*color/i.test(line) ? [`${f}:${i + 1}`] : [])));
    expect(found).toEqual([]);
  });

  it('palet dışında renk kodu yoktur', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('.test.ts') && f !== join('lib', 'palette.ts'));
    const found = files.flatMap((f) => readFileSync(join(SRC, f), 'utf8').split('\n')
      .flatMap((line, i) => (/#[0-9A-F]{3,8}\b|rgba?\(|['"](white|black|red|yellow|blue)['"]/i.test(line) ? [`${relative(SRC, join(SRC, f))}:${i + 1}`] : [])));
    expect(found).toEqual([]);
  });
});
