import { describe, expect, it } from 'vitest';
import { addAnswer, type Answers, nextReviews, passQuestion, resumeOrder, roundMarks, roundResult } from './round';
import { question } from './test-data';

describe('tekrar turunun sonu', () => {
  const [a, b, c] = [question(), question(), question()];
  const given = (...list: [string, 'A' | 'B' | 'C' | null][]) => list.reduce<Answers>((all, [id, letter]) => addAnswer(all, id, letter), new Map());
  it('yalnızca cevaplanan sorular sayılır, bilemedim yanlıştır, kalanlar ayrı durur', () => {
    const d = question();
    expect(roundResult([a, b, c, d], given([a.id, 'B'], [b.id, 'C'], [c.id, null]))).toEqual({ answered: 3, solved: [a.id], second: [], missed: [b.id, c.id], left: 1 });
  });
  it('turda doğru şık düzeltilince eski cevap yeni şıkka göre sayılır', () => {
    expect(roundResult([{ ...a, correctAnswer: 'C' }], given([a.id, 'C'])).solved).toEqual([a.id]);
  });
  it('ilk denemede olmayıp sonra yapılan soru ayrıca bildirilir', () => {
    expect(roundResult([a, b], given([a.id, 'C'], [a.id, 'B'], [b.id, 'B']))).toEqual({ answered: 2, solved: [a.id, b.id], second: [a.id], missed: [], left: 0 });
  });
  it('yanlış, geçilen ve görülmeyen soru birbirinden ayrılır', () => {
    const d = question();
    const order = [a, b, c, d].map((q) => q.id);
    expect(roundMarks([a, b, c, d], [...order, c.id], 3, given([a.id, 'B'], [b.id, 'C']))).toEqual(['made', 'wrong', 'passed', 'open']);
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

describe('erken bitirilen tur', () => {
  const none: Answers = new Map();
  it('kaldığı sorudan sürer, geçilenler sona kalır', () => {
    const answers = addAnswer(none, 'b', 'A');
    expect(resumeOrder(['a', 'b', 'c', 'd', 'a'], 2, answers)).toEqual(['c', 'd', 'a']);
  });
  it('cevaplanmış soruya geri dönmez', () => expect(resumeOrder(['a', 'b', 'c'], 0, addAnswer(none, 'a', null))).toEqual(['b', 'c']));
  it('sona gelindiyse geçilenleri baştan sorar', () => expect(resumeOrder(['a', 'b', 'a'], 3, addAnswer(none, 'b', 'A'))).toEqual(['a']));
});
