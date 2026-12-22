import type { Question, Reason } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { barHeight, calendar, calendarSummary, circleSize, columns, matrixHead, matrixOf, matrixSummary, memoryLine, memorySummary, topicRates, topicsHead, weekHead, weekName, weeksSummary } from './insight';
import { question } from './test-data';

const P = 'tyt-matematik-problemler', K = 'tyt-matematik-koklu-sayilar', F = 'tyt-fizik-hareket';
const many = (n: number, over: Partial<Question>) => Array.from({ length: n }, () => question({ status: 'active', ...over }));
const weeks = (added: number[], filled: number[]) => added.map((a, i) => ({ start: `2026-11-0${i + 1}`, added: a, filled: filled[i]! }));

describe('gidişat', () => {
  it('en yüksek sütun grafiğin boyunu doldurur, az soruda sütunlar şişmez', () => {
    expect([0, 5, 21].map((n) => barHeight(n, 21, 146))).toEqual([0, 35, 146]);
    expect(barHeight(1, 1, 146)).toBe(15);
  });
  it('başlık bu haftanın telafisini, yoksa gerçekte olanı söyler', () => {
    const quiet = [0, 0, 0, 0, 0, 0];
    expect(weekHead(weeks([...quiet, 9, 18], [1, 3, 4, 5, 6, 6, 6, 10]))).toEqual({ key: 'insight.head.best', n: 10 });
    expect(weekHead(weeks([...quiet, 9, 18], [1, 3, 4, 5, 6, 6, 10, 10]))).toEqual({ key: 'insight.head.filled', n: 10 });
    // Karşılaştıracak başka hafta yoksa "en iyi" denmez.
    expect(weekHead(weeks([...quiet, 0, 18], [...quiet, 0, 4]))).toEqual({ key: 'insight.head.filled', n: 4 });
    expect(weekHead(weeks([...quiet, 9, 2], [...quiet, 3, 0]))).toEqual({ key: 'insight.head.last', n: 3 });
    expect(weekHead(weeks([...quiet, 9, 2], [...quiet, 0, 0]))).toEqual({ key: 'insight.head.added', n: 2 });
    expect(weekHead(weeks([...quiet, 9, 0], [...quiet, 0, 0]))).toEqual({ key: 'insight.head.none', n: 0 });
  });
  it('haftalar bugünden geriye adlandırılır', () => {
    expect([7, 6, 0].map((i) => weekName(i, 8))).toEqual(['Bu hafta', 'Geçen hafta', '7 hafta önce']);
  });
});

describe('çalışılan günler', () => {
  // 23 Aralık 2026 çarşamba.
  const cal = calendar([{ day: '2026-11-29', n: 9 }, { day: '2026-12-05', n: 12 }, { day: '2026-12-12', n: 5 }, { day: '2026-12-22', n: 1 }], '2026-12-23');
  it('dört haftayı pazartesiden dizer, gelecek günler boş kalır', () => {
    expect([cal.cells.length, cal.cells[0]!.day, cal.cells[23]!.day, cal.cells[24]!.level]).toEqual([28, '2026-11-30', '2026-12-23', null]);
  });
  it('yoğunluğu en dolu güne göre üçe ayırır', () => {
    const level = (day: string) => cal.cells.find((c) => c.day === day)!.level;
    expect(['2026-12-23', '2026-12-22', '2026-12-12', '2026-12-05'].map(level)).toEqual([0, 1, 2, 3]);
  });
  it('tek soruluk gün tam dolu görünmez', () => expect(calendar([{ day: '2026-12-22', n: 1 }], '2026-12-23').cells[22]!.level).toBe(1));
  it('kaç gün çalışıldığını ve öne çıkan günü bulur; öne çıkan yoksa söylemez', () => {
    expect([cal.active, cal.busiest]).toEqual([3, 5]);
    expect(calendar([{ day: '2026-12-21', n: 3 }, { day: '2026-12-22', n: 3 }], '2026-12-23').busiest).toBeNull();
  });
});

describe('nedenler', () => {
  const cell = (n: number, topicId: string, reason: Reason) => many(n, { topicId, reason });
  const list = [...cell(3, P, 'islem'), ...cell(2, K, 'islem'), ...cell(1, P, 'dikkat'), ...cell(4, F, 'bilgi'), ...many(3, { topicId: P, reason: 'islem', filled: true })];
  const m = matrixOf(list);
  it('yalnızca açık soruları ders ve nedene ayırır, çok sorulu ders üsttedir', () => {
    expect(m.total).toBe(10);
    expect(m.rows.map((r) => [r.label, r.total, columns.map((c) => r.cells[c].n)])).toEqual([['Matematik', 6, [5, 1, 0, 0]], ['Fizik', 4, [0, 0, 4, 0]]]);
  });
  it('en büyük yuvarlağı ve oradaki konuyu verir', () => {
    expect(m.top).toMatchObject({ reason: 'islem', n: 5 });
    expect(m.rows[0]!.cells.islem.topic).toBe('Problemler');
  });
  it('başlık en sık nedeni ve onun en çok görüldüğü dersi söyler', () => expect(m.head).toEqual({ reason: 'islem', n: 5, subject: 'Matematik', inSubject: 5 }));
  it('beş açık sorudan önce kaç tane daha gerektiğini söyler', () => {
    expect([m.missing, matrixOf(cell(3, P, 'islem')).missing, matrixOf([]).missing]).toEqual([0, 2, 5]);
  });
  it('yuvarlağın alanı soru sayısıyla artar', () => {
    expect([circleSize(0, 15), circleSize(15, 15), circleSize(4, 16), circleSize(1, 400)]).toEqual([8, 50, 25, 12]);
  });
});

describe('konular', () => {
  const r = topicRates([...many(3, { topicId: F }), ...many(1, { topicId: P }), ...many(3, { topicId: P, filled: true }), ...many(2, { topicId: K })]);
  it('oranı en düşük konudan başlar, üç sorudan az olanı ayırır', () => {
    expect(r.rows.map((x) => [x.name, x.rate])).toEqual([['Hareket', 0], ['Problemler', 75]]);
    expect(r.few).toBe(1);
  });
  it('başlık toparlanan ve hiç telafisi olmayan konuyu söyler', () => expect(r.head).toEqual({ good: 'Problemler', none: 'Hareket' }));
  it('hiçbir konu yeterli değilse en yakın konunun eksiğini verir', () => {
    expect(topicRates(many(2, { topicId: K })).next).toEqual({ name: 'Köklü sayılar', missing: 1 });
    expect(topicRates([]).next).toBeNull();
  });
});

describe('hatırlama çizgisi', () => {
  const at = (days: number, asked: number, right: number) => ({ days, asked, right });
  it('beş cevaptan az gün çizilmez', () => {
    const line = memoryLine([at(1, 10, 5), at(3, 4, 4), at(7, 8, 6), at(15, 0, 0), at(30, 0, 0)]);
    expect(line.points.map((p) => p.rate)).toEqual([50, null, 75, null, null]);
    expect([line.last, line.missing]).toEqual([{ days: 7, rate: 75 }, 0]);
  });
  it('iki nokta yoksa kaç tekrar daha gerektiğini söyler', () => {
    const line = memoryLine([at(1, 9, 5), at(3, 2, 2), at(7, 0, 0), at(15, 0, 0), at(30, 0, 0)]);
    expect(line.missing).toBe(3);
    expect(memoryLine([at(1, 0, 0), at(3, 0, 0), at(7, 0, 0), at(15, 0, 0), at(30, 0, 0)]).missing).toBe(10);
  });
});

describe('VoiceOver özeti ve başlık cümleleri', () => {
  it('haftalar', () => {
    expect(weeksSummary(weeks([9, 11, 14, 12, 13, 10, 9, 18], [0, 1, 3, 4, 5, 6, 6, 10]))).toBe('Son 8 haftada 96 soru ekledin, 35 soruyu telafi ettin. En çok telafi: Bu hafta, 10 soru.');
    expect(weeksSummary(weeks([0, 0, 0, 0, 0, 0, 0, 6], [0, 0, 0, 0, 0, 0, 0, 0]))).toBe('Son 8 haftada 6 soru ekledin, 0 soruyu telafi ettin.');
  });
  it('günler', () => {
    expect(calendarSummary(calendar([{ day: '2026-12-05', n: 12 }, { day: '2026-12-12', n: 5 }, { day: '2026-12-22', n: 1 }], '2026-12-23'))).toBe('Son 24 günün 3’ünde çalışmışsın. En yoğun gün cumartesi.');
  });
  it('bu hafta fazladan sayılan gün en yoğun görünmez; her gün çalışıldıysa öyle denir', () => {
    const days = Array.from({ length: 22 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i - 1)).toISOString().slice(0, 10)).map((day) => ({ day, n: day === '2026-12-12' ? 2 : 1 }));
    const month = calendar(days, '2026-12-21');
    expect(month.busiest).toBe(5);
    expect(calendarSummary(month)).toBe('Son 22 günün hepsinde çalışmışsın. En yoğun gün cumartesi.');
  });
  it('nedenler', () => {
    const m = matrixOf([...many(5, { topicId: P, reason: 'islem' }), ...many(2, { topicId: F, reason: 'islem' }), ...many(1, { topicId: F, reason: 'sure' })]);
    expect(matrixHead(m)).toBe('8 açık sorunun 7’si işlem hatası. Bunların 5’i Matematik dersinde.');
    expect(matrixSummary(m)).toBe('2 dersten 8 açık soru, nedenlerine göre. En çok: Matematik, işlem hatası, 5 soru.');
  });
  it('konular', () => {
    expect(topicsHead(topicRates([...many(3, { topicId: F }), ...many(3, { topicId: P, filled: true })]))).toBe('Problemler toparlandı. Hareket konusunda henüz telafin yok.');
    expect(topicsHead(topicRates([...many(3, { topicId: P }), ...many(1, { topicId: P, filled: true })]))).toBe('En düşük oran Problemler konusunda, %25.');
  });
  it('hatırlama', () => {
    const at = (days: number, asked: number, right: number) => ({ days, asked, right });
    expect(memorySummary(memoryLine([at(1, 10, 5), at(3, 4, 4), at(7, 8, 6), at(15, 0, 0), at(30, 0, 0)]))).toBe('Aradan geçen güne göre doğru oranın: 1. gün yüzde 50, 7. gün yüzde 75.');
  });
});
