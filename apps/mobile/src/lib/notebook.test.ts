import { answerSrs } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { applyAttempts } from './attempts';
import { dueQuestions, reasonCounts, subjectHint, subjectSummaries, topicSummaries, unfinished } from './notebook';
import { OTHER_TOPIC, question, TOPIC } from './test-data';

describe('defter özeti', () => {
  it('yalnızca onaylı soruları sayar, açığı çok olan konu önce gelir', () => {
    const list = [question(), question({ topicId: OTHER_TOPIC }), question({ topicId: OTHER_TOPIC }), question({ filled: true }), question({ status: 'review' }), question({ topicId: 'yok' })];
    const topics = topicSummaries(list);
    expect(topics.map((k) => [k.path.topic.id, k.open, k.filled])).toEqual([[OTHER_TOPIC, 2, 0], [TOPIC, 1, 1]]);
    expect(topics[1]!.questions[0]!.filled).toBe(true);
    expect(subjectSummaries(list).reduce((n, s) => n + s.open, 0)).toBe(3);
    expect(subjectSummaries(list).reduce((n, s) => n + s.filled, 0)).toBe(1);
    expect(unfinished(list)).toHaveLength(1);
  });
  it('günü gelenleri eskiden yeniye sıralar', () => {
    const list = [question({ dueOn: '2026-12-22' }), question({ dueOn: '2026-12-24' }), question({ dueOn: '2026-12-20' }), question({ dueOn: null })];
    expect(dueQuestions(list, '2026-12-22').map((q) => q.dueOn)).toEqual(['2026-12-20', '2026-12-22']);
  });
  it('ipucu yalnızca belirgin bir neden varsa çıkar', () => {
    const hint = (r: ('islem' | 'bilgi' | 'sure')[]) => subjectHint(subjectSummaries(r.map((reason) => question({ reason })))[0]!);
    expect(hint(['islem', 'islem', 'bilgi'])).toMatchObject({ reason: 'islem', n: 2, total: 3 });
    expect(hint(['islem'])).toBeNull();
    expect(hint(['islem', 'bilgi', 'sure'])).toBeNull();
    expect(reasonCounts([question({ reason: 'sure' })])[0]).toEqual({ reason: 'sure', n: 1 });
  });
});

describe('çevrimdışı cevaplar', () => {
  const day = () => '2026-12-23';
  const at = (h: number) => `2026-12-23T0${h}:00:00.000Z`;
  it('sunucudaki kuralla aynı sonucu verir', () => {
    const q = question();
    const [after] = applyAttempts([q], [{ clientId: '1', questionId: q.id, answer: 'B', at: at(8) }], day);
    expect(after).toMatchObject(answerSrs({ stage: 0, filled: false, dueOn: '2026-12-23' }, true, '2026-12-23'));
    expect(after!.dueOn).toBe('2026-12-26');
  });
  it('cevapları veriliş sırasıyla uygular', () => {
    const q = question();
    const pending = [{ clientId: '2', questionId: q.id, answer: 'B' as const, at: at(9) }, { clientId: '1', questionId: q.id, answer: 'C' as const, at: at(8) }];
    expect(applyAttempts([q], pending, day)[0]).toMatchObject({ filled: true, stage: 0, dueOn: '2026-12-24' });
  });
  it('bilinmeyen ve onaysız soruya dokunmaz', () => {
    const q = question({ status: 'review' });
    expect(applyAttempts([q], [{ clientId: '1', questionId: q.id, answer: 'B', at: at(8) }, { clientId: '2', questionId: 'yok', answer: 'B', at: at(8) }], day)[0]).toBe(q);
  });
});
