import { compareCatalogs, LOCALES, translate } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { CATALOGS, type Key } from './catalogs';

describe('kataloglar', () => {
  it.each(LOCALES.filter((l) => l !== 'tr'))('%s Türkçe katalogla aynı anahtar ve değişkenleri taşır', (l) => {
    expect(compareCatalogs(CATALOGS.tr, CATALOGS[l])).toEqual([]);
  });
  it('tek metinlerde uzun tire ve emoji yok', () => {
    for (const l of LOCALES) for (const e of Object.values(CATALOGS[l])) {
      for (const s of typeof e === 'string' ? [e] : Object.values(e)) expect(s).not.toMatch(/[—\p{Extended_Pictographic}]/u);
    }
  });
  it('sayıya göre doğru biçimi seçer', () => {
    const t = (l: 'en' | 'ru' | 'ar', key: Key, n: number) => translate(CATALOGS[l], l, key, { n });
    expect(t('en', 'pdf.questions', 1)).toBe('1 question');
    expect([1, 3, 5, 21].map((n) => t('ru', 'pdf.questions', n))).toEqual(['1 задание', '3 задания', '5 заданий', '21 задание']);
    expect([1, 2, 5, 14].map((n) => t('ar', 'pdf.questions', n))).toEqual(['سؤال واحد', 'سؤالان', '5 أسئلة', '14 سؤالًا']);
  });
});
