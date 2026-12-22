import { describe, expect, it } from 'vitest';
import { findQuestion, HOLD, type Seen, start, step, toScreen } from './find-question';
import type { TextLine } from './find-question';
import samples from './ornek/satirlar.json';

/** Satırlar, örnek fotoğraflarımızda cihazdaki metin okuyucunun (modules/question-camera/ios/TextLines.swift) verdiği gerçek çıktı. */
const read = (id: keyof typeof samples) => samples[id].lines as TextLine[];
const line = (text: string, x: number, y: number, w = 0.3, h = 0.03): TextLine => ({ text, x, y, w, h });
/** Kısa bir soru: numarası, metni ve şıkları. */
const short = (no: number, x: number, y: number, letters = 'ABCDE') => [line(`${no}. Kaç eder?`, x, y), ...[...letters].map((l, i) => line(`${l}) ${i}`, x + 0.02, y + 0.05 * (i + 1), 0.08))];

describe('soru alanını bulma', () => {
  it('numarasından son şıkkına kadar bütün soruyu çerçeveler', () => {
    const q = findQuestion(read('01'), 5)!;
    expect(q.rect.x).toBeCloseTo(0.055, 2);
    expect(q.rect.y).toBeCloseTo(0.109, 2);
    expect(q.rect.x + q.rect.w).toBeCloseTo(0.942, 2);
    expect(q.rect.y + q.rect.h).toBeGreaterThan(0.78);
  });
  it('tabloyu ve grafiği de içine alır', () => {
    expect(findQuestion(read('31'), 5)!.rect.y).toBeCloseTo(0.07, 2);
    expect(findQuestion(read('16'), 4)!.rect.x).toBeCloseTo(0.055, 2);
  });
  it('okuyucunun kaçırdığı tek bir ara şık soruyu bozmaz', () => {
    expect(findQuestion(read('02'), 5)).not.toBeNull();
    expect(findQuestion(read('06'), 5)).not.toBeNull();
  });
  it('son şık görünmüyorsa bulmuş sayılmaz: çerçeve soruyu kesebilir', () => {
    expect(findQuestion(read('10'), 5)).toBeNull();
    expect(findQuestion(read('10'), 4)).not.toBeNull();
    expect(findQuestion(short(3, 0.1, 0.2, 'ABCD'), 5)).toBeNull();
  });
  it('şıksız metinde, numarasız metinde ve boş görüntüde bulmaz', () => {
    expect(findQuestion(read('39'), 5)).toBeNull();
    expect(findQuestion(read('05'), 5)).toBeNull();
    expect(findQuestion([], 5)).toBeNull();
    expect(findQuestion(short(3, 0.1, 0.2).slice(1), 5)).toBeNull();
  });
  it('kenardan taşan soru için kullanıcı kamerayı düzeltsin', () => {
    expect(findQuestion(short(3, 0, 0.2), 5)).toBeNull();
    expect(findQuestion(short(3, 0.1, 0.72), 5)).toBeNull();
  });
  it('üst üste sorularda ortadakini seçer, ortada soru yoksa seçmez', () => {
    const two = [...short(4, 0.1, 0.05), ...short(5, 0.1, 0.42)];
    expect(findQuestion(two, 5)!.rect.y).toBeCloseTo(0.42);
    expect(findQuestion(read('40'), 5)!.rect.y).toBeCloseTo(0.397, 1);
    expect(findQuestion([...short(4, 0.1, 0.03), ...short(5, 0.1, 0.62)], 5)).toBeNull();
  });
  it('ekrandaki çerçevenin içindeki soruyu seçer: çerçeve ekranın ortasından yukarıdadır', () => {
    const guide = { x: 0.05, y: 0.34, w: 0.9, h: 0.26 };
    const page = toScreen(read('uc-soru'), { w: 1320, h: 2451 }, { w: 440, h: 782 });
    const q = findQuestion(page, 5, guide)!;
    expect(q.words).toContain('kumag');
    expect(q.rect.y).toBeGreaterThan(guide.y);
    expect(q.rect.y + q.rect.h).toBeLessThan(guide.y + guide.h);
    // Çerçeve alttaki soruya çekilirse o seçilir.
    expect(findQuestion(page, 5, { ...guide, y: 0.6 })!.words).toContain('siniftaki');
  });
  it('çerçevede okunamayan bir soru daha varsa komşusunu seçmez', () => {
    const guide = { x: 0.05, y: 0.34, w: 0.9, h: 0.26 };
    const tiny = (no: number, y: number, letters: string) => [line(`${no}. Kaç eder?`, 0.1, y), ...[...letters].map((l, i) => line(`${l}) ${i}`, 0.1 + 0.15 * i, y + 0.04, 0.08))];
    expect(findQuestion([...tiny(4, 0.36, 'ABCDE'), ...tiny(5, 0.7, 'ABCDE')], 5, guide)).not.toBeNull();
    expect(findQuestion([...tiny(4, 0.36, 'ABCDE'), ...tiny(5, 0.48, 'ABC')], 5, guide)).toBeNull();
  });
  it('iki sütunlu sayfada yandaki soruyu karıştırmaz', () => {
    const page = [...short(4, 0.05, 0.3), ...short(9, 0.55, 0.3)];
    expect(findQuestion(page, 5)).toBeNull();
    const aimed = [...short(4, -0.35, 0.3), ...short(9, 0.35, 0.3)];
    expect(findQuestion(aimed, 5)!.rect.x).toBeCloseTo(0.35);
  });
  it('yan yana dizilmiş şıkları da okur', () => {
    const q = findQuestion([line('7. Hangisi doğrudur?', 0.1, 0.4, 0.8), line('A) 1  B) 2  C) 3', 0.12, 0.46, 0.5), line('D) 4', 0.12, 0.52, 0.1), line('E) 5', 0.45, 0.52, 0.1)], 5)!;
    expect(q.rect.y + q.rect.h).toBeCloseTo(0.55);
  });
});

describe('sabit tutunca çekme', () => {
  const rect = { x: 0.1, y: 0.2, w: 0.8, h: 0.5 };
  const seen = (dx = 0, words = ['bir', 'manav', 'elma']): Seen => ({ rect: { ...rect, x: rect.x + dx }, words });
  /** 200 ms arayla gelen kareler. */
  const play = (frames: (Seen | null)[], from = start) => frames.reduce((s, f, i) => step(s, f, (i + 1) * 200), from);

  it('aynı yerde yeterince durunca bir kez çeker', () => {
    const n = HOLD / 200;
    expect(play(Array(n).fill(seen())).shoot).toBe(false);
    const done = play(Array(n + 1).fill(seen()));
    expect(done.shoot).toBe(true);
    expect(step(done, seen(), (n + 2) * 200).shoot).toBe(false);
  });
  it('çerçeve kayınca süre baştan başlar', () => {
    const s = play([seen(), seen(), seen(), seen(0.2), seen(0.2), seen(0.2), seen(0.2), seen(0.2), seen(0.2)]);
    expect(s.shoot).toBe(false);
    expect(s.since).toBe(800);
  });
  it('tek bir okunamayan kare süreyi bozmaz, uzun kayıp bozar', () => {
    expect(play([seen(), null, seen()]).since).toBe(200);
    const lost = play([seen(), null, null, null]);
    expect(lost.found).toBeNull();
    expect(lost.since).toBeNull();
  });
  it('otomatik çekim kapalıyken çekmez ve soruyu çekilmiş saymaz', () => {
    const s = Array(20).fill(seen()).reduce<typeof start>((w, f, i) => step(w, f, i * 200, false), start);
    expect([s.shoot, s.taken, s.found !== null]).toEqual([false, false, true]);
  });
  it('çekilen soruyu ikinci kez çekmez, sıradakini çeker', () => {
    const n = HOLD / 200 + 1;
    const shot = play(Array(n).fill(seen()));
    const back = [...Array(5).fill(null), ...Array(n).fill(seen(0.05))].reduce<typeof shot>((s, f, i) => step(s, f, 5000 + i * 200), shot);
    expect(back.shoot).toBe(false);
    expect(back.taken).toBe(true);
    const next = Array(n).fill(seen(0, ['asagidaki', 'cumlede', 'mecaz'])).reduce<typeof shot>((s, f, i) => step(s, f, 9000 + i * 200), back);
    expect(next.shoot).toBe(true);
  });
});

describe('görüntüden ekrana', () => {
  it('ekranın dışında kalan kenarlar eksiye düşer', () => {
    // 3:4 görüntü, daha dar bir alanı doldurunca iki yanından taşar.
    const [l] = toScreen([line('5.', 0, 0.5, 1, 0.1)], { w: 300, h: 400 }, { w: 200, h: 400 });
    expect(l!.x).toBeCloseTo(-0.25);
    expect(l!.w).toBeCloseTo(1.5);
    expect(l!.y).toBeCloseTo(0.5);
  });
});
