import { type AttemptInput, answerSrs, type Question } from '@telafi/shared';
import { deviceDay } from './dates';
import { groupBy } from './group';

/**
 * Gönderilmeyi bekleyen cevapları sunucudan gelen soruların üstüne uygular.
 * Kural sunucudakiyle aynı olduğu için cevaplar gidince ekranda bir şey değişmez.
 */
export function applyAttempts(questions: Question[], pending: AttemptInput[], dayOf: (at: string) => string = (at) => deviceDay(new Date(at))): Question[] {
  if (!pending.length) return questions;
  const byQuestion = groupBy([...pending].sort((a, b) => a.at.localeCompare(b.at)), (a) => a.questionId);
  return questions.map((q) => {
    const list = byQuestion.get(q.id);
    if (!list || q.status !== 'active' || !q.correctAnswer) return q;
    let s = { stage: q.stage, filled: q.filled, dueOn: q.dueOn };
    for (const a of list) s = answerSrs(s, a.answer === q.correctAnswer, dayOf(a.at));
    return { ...q, ...s };
  });
}
