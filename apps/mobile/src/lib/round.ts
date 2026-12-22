import type { Question } from '@telafi/shared';
import { daysBetween } from './dates';
import { groupBy } from './group';

/** Turda verilen son cevaplar: soru numarası ve doğru olup olmadığı. */
export type Answers = Map<string, boolean>;

export function roundResult(round: Question[], answers: Answers) {
  const done = round.filter((q) => answers.has(q.id));
  return { answered: done.length, solved: done.filter((q) => answers.get(q.id)).map((q) => q.id), missed: done.filter((q) => !answers.get(q.id)).map((q) => q.id) };
}

/** Turdaki soruların bundan sonraki günleri, yakından uzağa. */
export function nextReviews(questions: Question[], today: string): { days: number; n: number }[] {
  const later = questions.filter((q) => q.dueOn && q.dueOn > today);
  return [...groupBy(later, (q) => q.dueOn!)].map(([day, list]) => ({ days: daysBetween(today, day), n: list.length })).sort((a, b) => a.days - b.days);
}
