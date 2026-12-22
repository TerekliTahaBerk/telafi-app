import { expect, it } from 'vitest';
import { barBottom, barSpace } from './navbar';

it('çubuk alt çizginin üstünde durur, çizgisi olmayan telefonda tasarımdaki 20 birimle', () => {
  expect(barBottom(34)).toBe(34);
  expect(barBottom(0)).toBe(20);
});

it('içerik çubuğun üstünde biter', () => {
  expect(barSpace(34)).toBeGreaterThan(34 + 68);
  expect(barSpace(0)).toBeGreaterThan(20 + 68);
});
