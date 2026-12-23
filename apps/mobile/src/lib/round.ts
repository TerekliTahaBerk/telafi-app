import type { Letter, Question } from '@telafi/shared';
import { daysBetween } from './dates';
import { groupBy } from './group';

/** Turda verilen son cevaplar: soru numarası ve şık. "Bilemedim" null'dır. */
export type Answers = ReadonlyMap<string, Letter | null>;

export function roundResult(round: Question[], answers: Answers) {
  const done = round.filter((q) => answers.has(q.id));
  const right = (q: Question) => answers.get(q.id) === q.correctAnswer;
  return { answered: done.length, solved: done.filter(right).map((q) => q.id), missed: done.filter((q) => !right(q)).map((q) => q.id), left: round.length - done.length };
}

/** Boş geçilen soru turun sonunda bir kez daha gelir. İkinci kez geçilirse ya da geriye başka soru kalmadıysa sıra değişmez. */
export function passQuestion(order: string[], index: number): string[] {
  const id = order[index]!;
  return index === order.length - 1 || order.indexOf(id) < index ? order : [...order, id];
}

/** Turdaki soruların bundan sonraki günleri, yakından uzağa. */
export function nextReviews(questions: Question[], today: string): { days: number; n: number }[] {
  const later = questions.filter((q) => q.dueOn && q.dueOn > today);
  return [...groupBy(later, (q) => q.dueOn!)].map(([day, list]) => ({ days: daysBetween(today, day), n: list.length })).sort((a, b) => a.days - b.days);
}
