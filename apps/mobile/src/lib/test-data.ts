import { type Me, type Question, subjectsOf } from '@telafi/shared';

const math = subjectsOf('YKS').flatMap((s) => s.subject.topics);
export const TOPIC = math[0]!.id;
export const OTHER_TOPIC = math[1]!.id;

let n = 0;
export const question = (over: Partial<Question> = {}): Question => {
  const id = `q${++n}`;
  return {
    id, clientId: `c-${id}`, status: 'active', failure: null, exam: 'YKS', topicId: TOPIC, text: 'x kaçtır?', options: [], math: {}, hasFigure: false, confidence: 1, missing: [], unsure: [], photoUrl: null,
    yourAnswer: 'A', correctAnswer: 'B', reason: 'islem', note: '', explanation: null, hint: null, explanationStatus: 'none', stage: 0, filled: false, dueOn: '2026-12-23',
    createdAt: '2026-12-22T09:00:00.000Z', updatedAt: '2026-12-22T09:00:00.000Z', ...over,
  };
};
export const me = (over: Partial<Me> = {}): Me => ({
  id: 'u', email: 'a@b.test', exam: 'YKS', track: 'sayisal', birthYear: 2000, isMinor: false, guardian: { status: 'not_needed', email: null }, aiConsent: true,
  plan: 'free', planUntil: null, planAutoRenew: false, appAccountToken: 't', usage: { questions: 0, questionLimit: 20, pdfs: 0, pdfLimit: 1, resetsOn: '2027-01-01' }, ...over,
});
