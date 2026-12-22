import { describe, expect, it } from 'vitest';
import { inReadingDirection, textStart } from './direction';

describe('yazım yönü', () => {
  it('Latin harfle başlayan Arapça cümle sağdan sola kurulur', () => {
    expect(inReadingDirection('TYT Matematik: 4 أسئلة تنتظرك', 'ar')).toBe('\u200FTYT Matematik: 4 أسئلة تنتظرك');
  });
  it('Arapça harf yoksa ve öteki dillerde metin değişmez', () => {
    expect(inReadingDirection('PDF', 'ar')).toBe('PDF');
    expect(inReadingDirection('TYT Matematik için 4 soru', 'tr')).toBe('TYT Matematik için 4 soru');
  });
  it('soldan sağa dillerde hizalama telefonun diline bırakılmaz', () => {
    // Bırakılırsa Arapça telefonda Türkçe yazılar sağa yaslanır.
    for (const l of ['tr', 'en', 'de', 'ru'] as const) expect(textStart(l)).toEqual({ textAlign: 'left' });
    expect(textStart('ar')).toBeNull();
  });
});
