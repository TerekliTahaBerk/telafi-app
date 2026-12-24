import type { Letter, Question } from '@telafi/shared';
import { daysBetween } from './dates';
import { groupBy } from './group';

/** Turda her soruya verilen cevaplar, veriliş sırasıyla. "Bilemedim" null'dır. */
export type Answers = ReadonlyMap<string, readonly (Letter | null)[]>;
export const addAnswer = (answers: Answers, id: string, letter: Letter | null): Answers => new Map(answers).set(id, [...(answers.get(id) ?? []), letter]);

/** Son cevap sayılır. `second`: telafi edilen ama ilk denemede olmayanlar. */
export function roundResult(round: Question[], answers: Answers) {
  const ids = (list: Question[]) => list.map((q) => q.id);
  const done = round.filter((q) => answers.has(q.id));
  const right = (q: Question) => answers.get(q.id)!.at(-1) === q.correctAnswer;
  const solved = done.filter(right);
  return {
    answered: done.length, solved: ids(solved), second: ids(solved.filter((q) => answers.get(q.id)!.some((a) => a !== q.correctAnswer))),
    missed: ids(done.filter((q) => !right(q))), left: round.length - done.length,
  };
}

export type Mark = 'made' | 'wrong' | 'passed' | 'open';
/** Üstteki yuvarlaklar: telafi edilen, yanlış, boş geçilen ve henüz gelmeyen soru. */
export function roundMarks(round: Question[], order: string[], index: number, answers: Answers): Mark[] {
  const { solved, missed } = roundResult(round, answers);
  const seen = order.slice(0, index);
  return round.map(({ id }) => (solved.includes(id) ? 'made' : missed.includes(id) ? 'wrong' : seen.includes(id) ? 'passed' : 'open'));
}

/** Boş geçilen soru turun sonunda bir kez daha gelir. İkinci kez geçilirse ya da geriye başka soru kalmadıysa sıra değişmez. */
export function passQuestion(order: string[], index: number): string[] {
  const id = order[index]!;
  return index === order.length - 1 || order.indexOf(id) < index ? order : [...order, id];
}

/** Erken bitirilen turun kalanı: kaldığı sorudan başlar, cevaplanmayan eskiler sona gelir. */
export const resumeOrder = (order: string[], index: number, answers: Answers): string[] =>
  [...new Set([...order.slice(index), ...order.slice(0, index)])].filter((id) => !answers.has(id));

/** Turdaki soruların bundan sonraki günleri, yakından uzağa. */
export function nextReviews(questions: Question[], today: string): { days: number; n: number }[] {
  const later = questions.filter((q) => q.dueOn && q.dueOn > today);
  return [...groupBy(later, (q) => q.dueOn!)].map(([day, list]) => ({ days: daysBetween(today, day), n: list.length })).sort((a, b) => a.days - b.days);
}
