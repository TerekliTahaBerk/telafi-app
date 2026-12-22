import { expect, it } from 'vitest';
import { atTime } from './turkish';

it('saat, okunuşuna göre bulunma eki alır', () => {
  expect(atTime(19, 30)).toBe('19.30’da');
  expect(atTime(7, 0)).toBe('07.00’de');
  expect(atTime(9, 0)).toBe('09.00’da');
  expect(atTime(13, 0)).toBe('13.00’te');
  expect(atTime(16, 0)).toBe('16.00’da');
  expect(atTime(20, 0)).toBe('20.00’de');
  expect(atTime(23, 0)).toBe('23.00’te');
});
