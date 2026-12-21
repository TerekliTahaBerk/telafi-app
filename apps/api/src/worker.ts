import { migrate, pool } from './db.ts';
import { log } from './log.ts';
import { explainJob, readJob } from './questions.ts';
import { type JobName, type Jobs, startQueue, stopQueue } from './queue.ts';
import { storage } from './storage.ts';

type Handler<N extends JobName> = (data: Jobs[N]) => Promise<void>;
/** Bir iş türü buraya eklenmeden kuyruğa atılırsa işlenmez; bu yüzden tür listesi tamamlandıkça burası dolar. */
export const HANDLERS: { [N in JobName]?: Handler<N> } = {
  read: ({ questionId }) => readJob(questionId),
  explain: ({ questionId }) => explainJob(questionId),
  'purge-files': async ({ prefix }) => {
    const n = await storage.removePrefix(prefix);
    log('info', 'files_purged', { count: n });
  },
  cleanup: async () => {
    await pool.query("delete from rate_events where at < now() - interval '2 days'");
    await pool.query("delete from login_codes where expires_at < now() - interval '1 day'");
    await pool.query('delete from sessions where expires_at < now()');
  },
};

/** Okuma beklenen iş; aynı anda birkaç öğrenci sırada takılmasın. */
const PARALLEL: Partial<Record<JobName, number>> = { read: 6, explain: 4 };

export async function startWorker() {
  const boss = await startQueue();
  for (const [name, handler] of Object.entries(HANDLERS) as [JobName, Handler<JobName>][])
    await boss.work<Jobs[JobName]>(name, { localConcurrency: PARALLEL[name] ?? 1, pollingIntervalSeconds: name === 'read' ? 0.5 : 2 }, async (jobs) => {
      for (const job of jobs) {
        try {
          await handler(job.data);
        } catch (e) {
          log('error', 'job_failed', { job: name, id: job.id, message: (e as Error).message });
          throw e;
        }
      }
    });
  await boss.schedule('cleanup', '17 3 * * *', {}, { tz: 'Europe/Istanbul' });
  log('info', 'worker_started', { jobs: Object.keys(HANDLERS) });
}

if (import.meta.main) {
  await migrate();
  await startWorker();
  for (const sig of ['SIGTERM', 'SIGINT'] as const)
    process.once(sig, async () => {
      await stopQueue().catch(() => {});
      await pool.end();
      process.exit(0);
    });
}
