import { expect, it } from 'vitest';
import { scatterOf, SPOTS, waveDelay } from './motion';

it('beş yuvarlak dağılınca yan yana tek sıra olur', () => {
  const row = SPOTS.map(([x, y], i) => { const [dx, dy] = scatterOf(i); return [x + dx, y + dy]; });
  expect(row).toEqual([[-1, 1], [0, 1], [1, 1], [2, 1], [3, 1]]);
});

it('dalga sütunda 80, satırda 160 ms arayla ilerler', () => {
  expect(waveDelay(0, 0)).toBe(0);
  expect(waveDelay(2, 3)).toBe(2 * 160 + 3 * 80);
});
