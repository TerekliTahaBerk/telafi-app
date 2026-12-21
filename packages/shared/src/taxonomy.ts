import data from './taxonomy.json' with { type: 'json' };
import type { Exam } from './exams.ts';

export type Topic = { id: string; name: string };
export type Subject = { id: string; name: string; topics: Topic[] };
export type Section = { id: string; name: string; subjects: Subject[] };
export type ExamTree = { id: Exam; optionCount: number; sections: Section[] };

export const TAXONOMY = data as { version: string; exams: ExamTree[] };

export type TopicPath = { exam: Exam; section: Section; subject: Subject; topic: Topic };
const byTopic = new Map<string, TopicPath>();
for (const e of TAXONOMY.exams)
  for (const section of e.sections)
    for (const subject of section.subjects)
      for (const topic of subject.topics) byTopic.set(topic.id, { exam: e.id, section, subject, topic });

export const findTopic = (id: string | null | undefined) => (id ? byTopic.get(id) : undefined);
export const examTree = (exam: Exam) => TAXONOMY.exams.find((e) => e.id === exam)!;
export const subjectsOf = (exam: Exam) =>
  examTree(exam).sections.flatMap((section) => section.subjects.map((subject) => ({ section, subject })));
/** "TYT Matematik" gibi; bölüm adı sınavla aynıysa tekrar edilmez. */
export const subjectLabel = (p: { exam: Exam; section: Section; subject: Subject }) =>
  p.section.name === p.exam || p.exam === 'KPSS' ? p.subject.name : `${p.section.name} ${p.subject.name}`;
