import { expect, it } from 'vitest';
import { t } from '.';
import { tr } from './tr';

it('metinlerde uzun tire, emoji ve boş metin yok', () => {
  for (const [key, text] of Object.entries(tr)) {
    expect([key, text.trim()]).not.toEqual([key, '']);
    expect(text).not.toMatch(/[—\p{Extended_Pictographic}]/u);
  }
});
it('değişkenleri yerine koyar', () => expect(t('pdf.questions', { n: 14 })).toBe('14 soru'));
