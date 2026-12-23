import { describe, expect, it } from 'vitest';
import { nextReviews, passQuestion, roundResult } from './round';
import { question } from './test-data';

describe('tekrar turunun sonu', () => {
  const [a, b, c] = [question(), question(), question()];
  it('yalnızca cevaplanan sorular sayılır, bilemedim yanlıştır, kalanlar ayrı durur', () => {
    const d = question();
    expect(roundResult([a, b, c, d], new Map([[a.id, 'B'], [b.id, 'C'], [c.id, null]] as const))).toEqual({ answered: 3, solved: [a.id], missed: [b.id, c.id], left: 1 });
  });
  it('turda doğru şık düzeltilince eski cevap yeni şıkka göre sayılır', () => {
    expect(roundResult([{ ...a, correctAnswer: 'C' }], new Map([[a.id, 'C']] as const)).solved).toEqual([a.id]);
  });
  it('sıradaki tekrarlar güne göre toplanır, bugün bekleyenler ve bitenler yazılmaz', () => {
    const list = [question({ dueOn: '2026-12-29' }), question({ dueOn: '2026-12-23' }), question({ dueOn: '2026-12-29' }), question({ dueOn: '2026-12-22' }), question({ dueOn: null })];
    expect(nextReviews(list, '2026-12-22')).toEqual([{ days: 1, n: 1 }, { days: 7, n: 2 }]);
  });
});

describe('boş geçilen soru', () => {
  it('turun sonuna bir kez daha konur', () => expect(passQuestion(['a', 'b', 'c'], 0)).toEqual(['a', 'b', 'c', 'a']));
  it('ikinci kez geçilince artık gelmez', () => expect(passQuestion(['a', 'b', 'a', 'c'], 2)).toEqual(['a', 'b', 'a', 'c']));
  it('geriye başka soru kalmadıysa hemen yeniden sorulmaz', () => expect(passQuestion(['a', 'b'], 1)).toEqual(['a', 'b']));
});
