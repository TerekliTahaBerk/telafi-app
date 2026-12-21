import { describe, expect, it } from 'vitest';
import { answerSrs, compareCatalogs, hasMath, initialSrs, INTERVALS, isMinorByYear, localDay, pickLocale, plainText, pluralForm, splitMath, translate } from './index.ts';

describe('aralıklı tekrar', () => {
  it('günü gelince doğru cevapla 1, 3, 7, 15, 30 gün ilerler ve biter', () => {
    let s = initialSrs('2026-01-01');
    expect(s).toEqual({ stage: 0, filled: false, dueOn: '2026-01-02' });
    const gaps: number[] = [];
    for (let i = 0; i < INTERVALS.length; i++) {
      const today = s.dueOn!;
      s = answerSrs(s, true, today);
      if (s.dueOn) gaps.push((Date.parse(s.dueOn) - Date.parse(today)) / 864e5);
    }
    expect(gaps).toEqual([3, 7, 15, 30]);
    expect(s).toEqual({ stage: 5, filled: true, dueOn: null });
  });
  it('yanlışta başa döner ve dolu yuvarlak yeniden açılır', () => {
    let s = answerSrs(initialSrs('2026-01-01'), true, '2026-01-02');
    expect(s.filled).toBe(true);
    s = answerSrs(s, false, '2026-01-05');
    expect(s).toEqual({ stage: 0, filled: false, dueOn: '2026-01-06' });
  });
  it('günü gelmeden çözmek yuvarlağı doldurur ama takvimi atlatmaz', () => {
    const s = answerSrs(initialSrs('2026-01-01'), true, '2026-01-01');
    expect(s).toEqual({ stage: 0, filled: true, dueOn: '2026-01-02' });
    expect(answerSrs(s, true, '2026-01-01')).toEqual(s);
  });
  it('gün, kullanıcının saat dilimine göre değişir', () => {
    const at = new Date('2026-12-21T21:30:00Z');
    expect(localDay(at, 'Europe/Istanbul')).toBe('2026-12-22');
    expect(localDay(at, 'America/New_York')).toBe('2026-12-21');
  });
});

describe('yaş', () => {
  const now = new Date('2026-12-22T00:00:00Z');
  it('yaş kesin 18 üstü değilse 18 altı sayılır', () => {
    expect(isMinorByYear(2009, now)).toBe(true);
    expect(isMinorByYear(2008, now)).toBe(true);
    expect(isMinorByYear(2007, now)).toBe(false);
  });
});

describe('matematik ayırma', () => {
  it('metin ve LaTeX parçalarını ayırır', () => {
    expect(splitMath('Ne kadar $x^2$ eder?')).toEqual([
      { type: 'text', value: 'Ne kadar ' }, { type: 'math', value: 'x^2', display: false }, { type: 'text', value: ' eder?' },
    ]);
    expect(splitMath('$$a$$')).toEqual([{ type: 'math', value: 'a', display: true }]);
  });
  it('kapanmamış $ ve \\$ düz yazıdır', () => {
    expect(hasMath('fiyat 5$ oldu')).toBe(false);
    expect(splitMath('\\$5 ve \\$6')).toEqual([{ type: 'text', value: '$5 ve $6' }]);
  });
  it('okunur düz metin üretir', () => {
    expect(plainText('$\\frac{1}{2}$ ve $\\sqrt{3}$')).toBe('(1)/(2) ve √(3)');
    expect(plainText('açı $40^{\\circ}$')).toBe('açı 40°');
    expect(plainText('$\\frac{2^{5}+2^{5}}{2^{3}}$')).toBe('(2^5+2^5)/(2^3)');
    expect(plainText('$3^{x+1}$ ve $10^{-3}$')).toBe('3^(x+1) ve 10^-3');
    expect(plainText('$\\frac{x_{1}}{2}$')).toBe('(x1)/(2)');
  });
});

describe('dil', () => {
  it('Rusça ve Arapça çoğul biçimleri', () => {
    expect([1, 2, 5, 11, 21, 22, 112].map((n) => pluralForm('ru', n))).toEqual(['one', 'few', 'many', 'many', 'one', 'few', 'many']);
    expect([0, 1, 2, 3, 11, 100, 103].map((n) => pluralForm('ar', n))).toEqual(['zero', 'one', 'two', 'few', 'many', 'other', 'few']);
  });
  it('değişken yerleştirir ve eksik anahtarda hata verir', () => {
    expect(translate({ a: { one: '{n} soru', other: '{n} sorular' } }, 'en', 'a', { n: 2 })).toBe('2 sorular');
    expect(() => translate({}, 'tr', 'yok')).toThrow();
  });
  it('katalog farkını bulur', () => {
    expect(compareCatalogs({ a: '{n} x', b: 'y' }, { a: 'x', c: 'z' })).toEqual(['değişken farkı: a ({n} / )', 'eksik: b', 'fazla: c']);
  });
  it('dil etiketini eşler', () => {
    expect(pickLocale(['de-AT'])).toBe('de');
    expect(pickLocale(['fr-FR', 'tr-TR'])).toBe('tr');
    expect(pickLocale(['ja'])).toBe('en');
  });
});
