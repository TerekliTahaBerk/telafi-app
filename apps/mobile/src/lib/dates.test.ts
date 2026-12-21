import { describe, expect, it } from 'vitest';
import { addedAgo, clock, dateOn, deviceDay, perMonth, whenDue } from './dates';
import { ofThem, ofThemObject, onDate } from './turkish';

describe('tarih ve saat', () => {
  it('gün telefonun saatine göre değişir', () => {
    expect(deviceDay(new Date('2026-12-22T20:59:00Z'))).toBe('2026-12-22');
    expect(deviceDay(new Date('2026-12-22T21:01:00Z'))).toBe('2026-12-23');
  });
  it('tekrar gününü yakınlığına göre söyler', () => {
    const at = (d: string, l: 'tr' | 'ru' | 'ar' = 'tr') => whenDue(d, '2026-12-22', l);
    expect(at('2026-12-20').key).toBe('when.now');
    expect(at('2026-12-23').key).toBe('when.tomorrow');
    expect(at('2026-12-25')).toEqual({ key: 'when.weekday', day: 'Cuma' });
    expect(at('2026-12-25', 'ru').day).toBe('в пятницу');
    expect(at('2026-12-29')).toEqual({ key: 'when.date', day: '29 Aralık’ta' });
    expect(at('2026-12-29', 'ar').day).toMatch(/^29 /);
  });
  it('eklenme gününü söyler', () => {
    const ago = (d: string) => addedAgo(`${d}T09:00:00Z`, '2026-12-22', 'tr');
    expect(ago('2026-12-22').key).toBe('ago.today');
    expect(ago('2026-12-21').key).toBe('ago.yesterday');
    expect(ago('2026-12-18')).toMatchObject({ key: 'ago.days', n: 4 });
    expect(ago('2026-12-12').key).toBe('ago.week');
    expect(ago('2026-11-01')).toMatchObject({ key: 'ago.date', day: '1 Kasım' });
  });
  it('saat ve para biçimi dile uyar', () => {
    expect(clock(19, 0, 'tr')).toBe('19.00');
    expect(clock(7, 5, 'de')).toBe('07:05');
    expect(perMonth(599.99, '₺599,99', 'TRY', 'tr')).toBe('₺50');
    expect(perMonth(9.99, '$9.99', 'USD', 'tr')).toBe('$0.83');
    expect(perMonth(24, '24,00 €', 'EUR', 'en')).toBe('2,00 €');
    expect(perMonth(24, '٢٤٫٠٠ €', 'EUR', 'en')).toBe('€2.00');
    expect(dateOn('2027-01-01', 'de')).toBe('1. Januar');
  });
});

describe('Türkçe ekler', () => {
  it('sayının okunuşuna uyar', () => {
    expect([1, 3, 6, 8, 9, 10, 14, 20, 30, 40, 60, 100, 500].map(ofThem)).toEqual(['1’i', '3’ü', '6’sı', '8’i', '9’u', '10’u', '14’ü', '20’si', '30’u', '40’ı', '60’ı', '100’ü', '500’ü']);
    expect([2, 14, 20].map(ofThemObject)).toEqual(['2’sini', '14’ünü', '20’sini']);
    expect(onDate('2027-04-23')).toBe('23 Nisan’da');
  });
});
