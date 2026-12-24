import { forgetActivity } from './activity.ts';
import { migrate, pool } from './db.ts';
import { ApiFail } from './errors.ts';
import { insightJob } from './insight.ts';
import { log } from './log.ts';
import { cleanPdfs, pdfJob, pdfMailJob } from './pdf.ts';
import { forgetProblems, reportCaught, reportCrashes } from './problems.ts';
import { explainJob, failStuck, readJob } from './questions.ts';
import { type JobName, type Jobs, startQueue, stopQueue } from './queue.ts';
import { keepListsWarm } from './reading.ts';
import { revenuecatJob } from './revenuecat.ts';
import { storage } from './storage.ts';
import { forgetNotifications } from './store.ts';
import { summaryJob } from './summary.ts';

type Handler<N extends JobName> = (data: Jobs[N]) => Promise<void>;
export const HANDLERS: { [N in JobName]: Handler<N> } = {
  read: ({ questionId }) => readJob(questionId),
  explain: ({ questionId }) => explainJob(questionId),
  insight: ({ userId }) => insightJob(userId),
  pdf: ({ pdfId }) => pdfJob(pdfId),
  'pdf-mail': ({ pdfId }) => pdfMailJob(pdfId),
  'purge-files': async ({ prefix }) => {
    const n = await storage.removePrefix(prefix);
    log('info', 'files_purged', { count: n });
  },
  cleanup: async () => {
    await failStuck();
    await pool.query("delete from rate_events where at < now() - interval '2 days'");
    await pool.query("delete from login_codes where expires_at < now() - interval '1 day'");
    await pool.query('delete from sessions where expires_at < now()');
    await forgetNotifications();
    await forgetActivity();
    await forgetProblems();
    await cleanPdfs();
  },
  warm: () => keepListsWarm(),
  summary: () => summaryJob(),
  revenuecat: ({ signedPayload }) => revenuecatJob(signedPayload),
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
          // Gönderilemeyen mail kendi hatasını yazmıştır.
          if (!(e instanceof ApiFail)) await reportCaught('job', e, { place: name });
          throw e;
        }
      }
    });
  await boss.schedule('cleanup', '7,37 * * * *', {}, { tz: 'Europe/Istanbul' });
  await boss.schedule('warm', '*/5 * * * *', {}, { tz: 'Europe/Istanbul' });
  await boss.schedule('summary', '0,30 9-23 * * *', {}, { tz: 'Europe/Istanbul' });
  log('info', 'worker_started', { jobs: Object.keys(HANDLERS) });
}

if (import.meta.main) {
  reportCrashes('worker');
  await migrate();
  await startWorker();
  for (const sig of ['SIGTERM', 'SIGINT'] as const)
    process.once(sig, async () => {
      await stopQueue().catch(() => {});
      await pool.end();
      process.exit(0);
    });
}
