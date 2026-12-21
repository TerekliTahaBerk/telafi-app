import { type ConfirmInput, type Exam, type Letter, lettersFor, type Option, type Question } from '@telafi/shared';

/** Şık sayısını sınava uydurur: LGS dört, diğerleri beş. */
export const fitOptions = (options: Option[], exam: Exam): Option[] =>
  lettersFor(exam).map((letter) => ({ letter, text: options.find((o) => o.letter === letter)?.text ?? '' }));

export type Draft = {
  exam: Exam;
  topicId: string | null;
  text: string;
  options: Option[];
  yourAnswer: Letter | null;
  correctAnswer: Letter | null;
};
export const draftOf = (q: Question, fallback: Exam): Draft => {
  const exam = q.exam ?? fallback;
  return { exam, topicId: q.topicId, text: q.text, options: fitOptions(q.options, exam), yourAnswer: q.yourAnswer, correctAnswer: q.correctAnswer };
};
export function withExam(d: Draft, exam: Exam): Draft {
  if (exam === d.exam) return d;
  const letters = lettersFor(exam);
  const keep = (l: Letter | null) => (l && letters.includes(l) ? l : null);
  return { ...d, exam, topicId: null, options: fitOptions(d.options, exam), yourAnswer: keep(d.yourAnswer), correctAnswer: keep(d.correctAnswer) };
}

export type DraftProblem = 'text' | 'topic' | 'correct' | 'same';
export function draftProblem(d: Draft): DraftProblem | null {
  if (!d.text.trim()) return 'text';
  if (!d.topicId) return 'topic';
  if (!d.correctAnswer) return 'correct';
  if (d.correctAnswer === d.yourAnswer) return 'same';
  return null;
}
export const toConfirm = (d: Draft, reason: ConfirmInput['reason'], note: string): ConfirmInput => ({
  ...d, topicId: d.topicId!, correctAnswer: d.correctAnswer!, text: d.text.trim(), options: d.options.map((o) => ({ ...o, text: o.text.trim() })), reason, note: note.trim(),
});
