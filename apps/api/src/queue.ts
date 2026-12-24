import { PgBoss } from 'pg-boss';
import { env } from './env.ts';
import { log } from './log.ts';
import { reportCaught } from './problems.ts';

export type Jobs = {
  read: { questionId: string };
  explain: { questionId: string };
  insight: { userId: string };
  pdf: { pdfId: string };
  /** Kuyruğa yalnızca kimlik girer; bağlantı imzası iş çalışırken üretilir. Kod mailleri kuyruğa girmez. */
  'pdf-mail': { pdfId: string };
  'purge-files': { prefix: string };
  cleanup: Record<string, never>;
  /** Konu listesini modelin önbelleğinde tutar. */
  warm: Record<string, never>;
  /** Dünün abonelik özetini uygulamanın sahibine gönderir. */
  summary: Record<string, never>;
  /** Apple'ın imzalı abonelik bildirimi, geldiği gibi. */
  revenuecat: { signedPayload: string };
};
export type JobName = keyof Jobs;
export const JOB_NAMES: JobName[] = ['read', 'explain', 'insight', 'pdf', 'pdf-mail', 'purge-files', 'cleanup', 'warm', 'summary', 'revenuecat'];
/** RevenueCat saatlerce kapalı kalsa da bildirim kaybolmasın: 30 saniyeden başlayıp katlanarak en az 8 saat dener. */
const PATIENT: Partial<Record<JobName, { retryLimit: number; retryDelay: number }>> = { revenuecat: { retryLimit: 10, retryDelay: 30 } };

let boss: PgBoss | undefined;
export async function startQueue() {
  if (boss) return boss;
  const b = new PgBoss({ connectionString: env.DATABASE_URL, max: 4 });
  b.on('error', (e: Error) => {
    log('error', 'queue', { message: e.message });
    void reportCaught('job', e, { place: 'kuyruk' });
  });
  await b.start();
  for (const name of JOB_NAMES)
    await b.createQueue(name, { retryLimit: 3, retryDelay: 5, retryBackoff: true, expireInSeconds: 300, deleteAfterSeconds: 86400, ...PATIENT[name] });
  boss = b;
  return b;
}
export async function stopQueue() {
  await boss?.stop({ graceful: true, timeout: 10_000 });
  boss = undefined;
}

/** Testler işi elle çalıştırmak için bunu değiştirir. */
export let enqueue = async <N extends JobName>(name: N, data: Jobs[N]): Promise<void> => {
  const b = await startQueue();
  await b.send(name, data);
};
export const setEnqueue = (fn: typeof enqueue) => { enqueue = fn; };
