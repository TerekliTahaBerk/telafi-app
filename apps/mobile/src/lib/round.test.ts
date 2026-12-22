import { describe, expect, it } from 'vitest';
import { nextReviews, roundResult } from './round';
import { question } from './test-data';

describe('tekrar turunun sonu', () => {
  const [a, b, c] = [question(), question(), question()];
  it('yalnızca cevaplanan sorular sayılır', () => {
    expect(roundResult([a, b, c], new Map([[a.id, true], [b.id, false]]))).toEqual({ answered: 2, solved: [a.id], missed: [b.id] });
  });
  it('sıradaki tekrarlar güne göre toplanır, bugün bekleyenler ve bitenler yazılmaz', () => {
    const list = [question({ dueOn: '2026-12-29' }), question({ dueOn: '2026-12-23' }), question({ dueOn: '2026-12-29' }), question({ dueOn: '2026-12-22' }), question({ dueOn: null })];
    expect(nextReviews(list, '2026-12-22')).toEqual([{ days: 1, n: 1 }, { days: 7, n: 2 }]);
  });
});
