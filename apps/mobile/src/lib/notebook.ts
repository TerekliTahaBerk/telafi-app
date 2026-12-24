import { findTopic, type Question, REASONS, type Reason, subjectLabel, TAXONOMY, type TopicPath } from '@telafi/shared';
import { fold } from './fold';
import { groupBy } from './group';
import { plain } from './plain';

export type TopicSummary = { path: TopicPath; questions: Question[]; open: number; filled: number };
export type SubjectSummary = { id: string; label: string; topics: TopicSummary[]; open: number; filled: number };

export const activeOnes = (questions: Question[]) => questions.filter((q) => q.status === 'active');
/** Dolu yuvarlaklar önce gelir. */
const byFilled = (a: Question, b: Question) => Number(b.filled) - Number(a.filled) || b.createdAt.localeCompare(a.createdAt);

export function topicSummaries(questions: Question[]): TopicSummary[] {
  const groups = groupBy(activeOnes(questions), (q) => q.topicId);
  return [...groups]
    .flatMap(([id, list]) => {
      const path = findTopic(id);
      if (!path) return [];
      const filled = list.filter((q) => q.filled).length;
      return [{ path, questions: [...list].sort(byFilled), open: list.length - filled, filled }];
    })
    .sort((a, b) => b.open - a.open || b.filled - a.filled || a.path.topic.name.localeCompare(b.path.topic.name, 'tr'));
}

const SUBJECTS = TAXONOMY.exams.flatMap((e) => e.sections.flatMap((s) => s.subjects.map((x) => x.id)));

/** Ders sekmeleri hep konu listesindeki sırayla durur; soru çözüldükçe yer değiştirmez. Aynı adda iki ders varsa bölüm adı eklenir (TYT Matematik, AYT Matematik). */
export function subjectSummaries(questions: Question[]): SubjectSummary[] {
  const groups = groupBy(topicSummaries(questions), (t) => t.path.subject.id);
  const list = [...groups].map(([id, topics]) => ({ id, topics, open: topics.reduce((n, t) => n + t.open, 0), filled: topics.reduce((n, t) => n + t.filled, 0) }));
  const names = list.map((s) => s.topics[0]!.path.subject.name);
  return list
    .map((s, i) => ({ ...s, label: names.filter((n) => n === names[i]).length > 1 ? subjectLabel(s.topics[0]!.path) : names[i]! }))
    .sort((a, b) => SUBJECTS.indexOf(a.id) - SUBJECTS.indexOf(b.id));
}
/** Defter açılınca seçili gelen ders: açık sorusu en çok olan. */
export const busiest = (subjects: SubjectSummary[]) => subjects.reduce<SubjectSummary | undefined>((a, b) => (a && a.open >= b.open ? a : b), undefined);

const inSubject = (q: Question, subjectId: string) => findTopic(q.topicId)?.subject.id === subjectId;

export const dueQuestions = (questions: Question[], today: string, subjectId?: string) =>
  activeOnes(questions)
    .filter((q) => q.dueOn !== null && q.dueOn <= today && (!subjectId || inSubject(q, subjectId)))
    .sort((a, b) => a.dueOn!.localeCompare(b.dueOn!) || a.createdAt.localeCompare(b.createdAt));

/** Onay, okuma ya da düzeltme bekleyenler. */
export const unfinished = (questions: Question[]) => questions.filter((q) => q.status !== 'active');

export function reasonCounts(questions: Question[]): { reason: Reason; n: number }[] {
  return REASONS.map((reason) => ({ reason, n: questions.filter((q) => q.reason === reason).length })).sort((a, b) => b.n - a.n);
}

/** Defterdeki sarı cümle için: en çok açık sorusu olan konuda öne çıkan neden. Belirgin bir neden yoksa null. */
export function subjectHint(subject: SubjectSummary): { topic: string; total: number; reason: Reason; n: number } | null {
  const top = subject.topics[0];
  if (!top || top.open < 2) return null;
  const [first] = reasonCounts(top.questions.filter((q) => !q.filled));
  if (!first || first.n < 2 || first.n * 2 < top.open) return null;
  return { topic: top.path.topic.name, total: top.open, reason: first.reason, n: first.n };
}

/** İçgörü tablosundaki bir yuvarlağın soruları: dersi ve nedeni aynı olan açık sorular. */
export const inCell = (questions: Question[], subjectId: string, reason: string) =>
  activeOnes(questions).filter((q) => !q.filled && q.reason === reason && inSubject(q, subjectId));

/** Yazılan bütün sözcükler sorunun metninde, şıklarında, notunda ya da ders ve konu adında geçmeli. Formül göründüğü gibi aranır. */
export function searchQuestions(questions: Question[], query: string): Question[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return activeOnes(questions).filter((q) => {
    const path = findTopic(q.topicId);
    const all = fold([q.text, ...q.options.map((o) => o.text)].map(plain).concat(q.note, path ? [path.topic.name, subjectLabel(path)] : []).join('\n'));
    return words.every((w) => all.includes(w));
  });
}
