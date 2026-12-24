import { type AppProblem, cleanMessage, cleanStack, PROBLEMS_PER_REPORT, type ProblemReport } from '@telafi/shared';

export const toProblem = (kind: AppProblem, place: string, e: unknown, at = new Date()): ProblemReport => ({
  kind, place, message: cleanMessage(e instanceof Error ? `${e.name}: ${e.message}` : String(e)) || kind, stack: e instanceof Error ? cleanStack(e.stack ?? '') : '', at: at.toISOString(), n: 1,
});

const same = (a: ProblemReport) => (b: ProblemReport) => a.kind === b.kind && a.place === b.place && a.message === b.message;

export function addProblem(list: ProblemReport[], p: ProblemReport): ProblemReport[] {
  const old = list.find(same(p));
  return [...list.filter((x) => x !== old), { ...p, n: (old?.n ?? 0) + p.n }].slice(-PROBLEMS_PER_REPORT);
}

/** Sunucuya ulaşanlar çıkar. Gönderim sürerken aynı hata yine çıktıysa farkı kalır. */
export const dropSent = (now: ProblemReport[], sent: ProblemReport[]): ProblemReport[] =>
  now.map((p) => ({ ...p, n: p.n - (sent.find(same(p))?.n ?? 0) })).filter((p) => p.n > 0);
