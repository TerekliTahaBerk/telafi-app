import { findTopic, LIMITS, LOW_CONFIDENCE, PDF_LINK_DAYS, PDF_MAX_QUESTIONS, type PdfJob, type zPdfRequest } from '@telafi/shared';
import sharp from 'sharp';
import type { z } from 'zod';
import { type BookletQuestion, bookletHtml, renderPdf } from './booklet.ts';
import { hash, same, signedFileUrl } from './crypto.ts';
import { lockUser, one, pool, rows, tx } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { esc, page } from './html.ts';
import { log } from './log.ts';
import { pdfMail, sendMail } from './mail.ts';
import { cleanPhoto } from './photo.ts';
import { reportCaught } from './problems.ts';
import { enqueue } from './queue.ts';
import { storage, userPrefix } from './storage.ts';
import { t } from './texts.ts';
import { MONTH_START, plan } from './users.ts';

type Row = Record<string, any>;
const prefix = (r: Row) => `${userPrefix(r.user_id)}pdf/${r.id}/`;
const live = (r: Row) => r.status === 'done' && r.file_key && r.expires_at > new Date();
const toJob = (r: Row): PdfJob => ({
  id: r.id, status: r.status, count: r.question_ids.length, ready: r.ready, url: live(r) ? signedFileUrl(r.file_key) : null,
  emailedAt: r.emailed_at?.toISOString() ?? null, createdAt: r.created_at.toISOString(),
});

export async function getPdf(userId: string, id: string) {
  const r = await one(pool, 'select * from pdf_jobs where id = $1 and user_id = $2', [id, userId]);
  if (!r) throw new ApiFail('not_found');
  return toJob(r);
}

export async function requestPdf(userId: string, input: z.output<typeof zPdfRequest>) {
  const row = await tx(async (c) => {
    await lockUser(c, userId);
    const p = await plan(c, userId);
    const limits = LIMITS[p.plan];
    // Hazırlanmakta olanlar da sayılır; yarıda kalmış eski bir iş hakkı kilitlemez.
    const used = await one<{ month: number; day: number; waiting: number }>(c, `select
      count(*) filter (where at >= ${MONTH_START})::int as month, count(*) filter (where at >= now() - interval '1 day')::int as day,
      (select count(*)::int from pdf_jobs where user_id = $1 and status = 'queued' and created_at > now() - interval '30 minutes') as waiting
      from usage_events where user_id = $1 and kind = 'pdf'`, [userId]);
    if (used!.month + used!.waiting >= limits.pdfPerMonth || ('pdfPerDay' in limits && used!.day + used!.waiting >= limits.pdfPerDay)) throw new ApiFail('quota_pdf');
    const q = await rows<{ id: string }>(c, `select id from questions where user_id = $1 and status = 'active' and not filled and topic_id = any($2) order by array_position($2, topic_id), confirmed_at limit $3`,
      [userId, input.topicIds, PDF_MAX_QUESTIONS]);
    if (!q.length) throw new ApiFail('bad_request', 'topicIds');
    return (await one(c, `insert into pdf_jobs (user_id, question_ids, answer_key, work_space) values ($1, $2, $3, $4) returning *`,
      [userId, q.map((r) => r.id), input.answerKey, input.workSpace]))!;
  });
  await enqueue('pdf', { pdfId: row.id });
  return toJob(row);
}

/** Şekilli soruda kırpılmış şekil, okunması şüpheli soruda fotoğrafın tamamı kullanılır. */
async function forBooklet(q: Row): Promise<BookletQuestion> {
  const base = { topicId: q.topic_id, text: q.text, options: q.options, math: q.math, correct: q.correct_answer };
  const box = q.figure_box as { x: number; y: number; w: number; h: number } | null;
  const whole = box && box.w === 1 && box.h === 1;
  const unsure = (q.confidence ?? 1) < LOW_CONFIDENCE || q.options.some((o: { text: string }) => !o.text) || whole;
  if (!unsure && !q.has_figure) return { ...base, mode: 'text', image: null };
  const file = q.photo_key ? await storage.get(q.photo_key) : null;
  if (!file) return { ...base, mode: 'text', image: null };
  const image = await sharp(await cleanPhoto(file.body, unsure ? null : box)).resize({ width: 1100, withoutEnlargement: true }).png({ palette: true, colours: 16, compressionLevel: 9 }).toBuffer();
  return { ...base, mode: unsure ? 'photo' : 'figure', image };
}

export async function pdfJob(pdfId: string) {
  const job = await one(pool, "select * from pdf_jobs where id = $1 and status = 'queued'", [pdfId]);
  if (!job) return;
  try {
    const list = await rows(pool, 'select * from questions where id = any($1::uuid[]) and user_id = $2 order by array_position($1::uuid[], id)', [job.question_ids, job.user_id]);
    if (!list.length) throw new Error('soru kalmadı');
    const questions: BookletQuestion[] = [];
    for (const q of list) {
      questions.push(await forBooklet(q));
      await pool.query('update pdf_jobs set ready = $2 where id = $1', [pdfId, questions.length]);
    }
    const html = await bookletHtml({ questions, answerKey: job.answer_key, workSpace: job.work_space });
    // Chromium açılışta nadiren düşebilir; bir kez daha denenir.
    const { pdf, pages } = await renderPdf(html).catch((e) => { log('warn', 'pdf_retry', { message: (e as Error).message }); return renderPdf(html); });
    const key = `${prefix(job)}kitapcik.pdf`;
    await storage.put(key, pdf, 'application/pdf');
    const done = await tx(async (c) => {
      await lockUser(c, job.user_id);
      const r = await one(c, `update pdf_jobs set status = 'done', file_key = $2, expires_at = now() + make_interval(days => $3), question_ids = $4 where id = $1 and status = 'queued' returning id`,
        [pdfId, key, PDF_LINK_DAYS, list.map((q) => q.id)]);
      if (r) await c.query("insert into usage_events (user_id, kind, ref) values ($1, 'pdf', $2) on conflict (kind, ref) do nothing", [job.user_id, pdfId]);
      return Boolean(r);
    });
    // Hesap bu sırada silindiyse dosya geride kalmasın.
    if (!done) return void (await storage.removePrefix(prefix(job)));
    log('info', 'pdf_ready', { questions: list.length, pages, kb: Math.round(pdf.length / 1024) });
    await enqueue('pdf-mail', { pdfId });
  } catch (e) {
    log('error', 'pdf_failed', { message: (e as Error).message });
    await reportCaught('pdf', e, { userId: job.user_id });
    await pool.query("update pdf_jobs set status = 'failed' where id = $1 and status = 'queued'", [pdfId]);
  }
}

export const pdfLink = (id: string) => `${env.PUBLIC_URL}/kitapcik/${id}/${hash('pdf-link', id)}`;

export async function pdfMailJob(pdfId: string) {
  const r = await one(pool, "select p.*, u.email from pdf_jobs p join users u on u.id = p.user_id where p.id = $1 and p.status = 'done' and p.emailed_at is null", [pdfId]);
  if (!r) return;
  const counts = await rows<{ topic_id: string; n: number }>(pool, 'select topic_id, count(*)::int as n from questions where id = any($1::uuid[]) group by 1 order by n desc', [r.question_ids]);
  await sendMail(pdfMail(r.email, {
    id: r.id, url: pdfLink(r.id), count: r.question_ids.length, answerKey: r.answer_key,
    topics: counts.map((x) => ({ name: findTopic(x.topic_id)?.topic.name ?? '', n: x.n })),
  }));
  await pool.query('update pdf_jobs set emailed_at = now() where id = $1', [pdfId]);
}

/** Maildeki bağlantı. İmza doğru değilse iş hiç yokmuş gibi davranır. */
export async function openPdfLink(id: string, sig: string) {
  const r = same(sig, hash('pdf-link', id)) ? await one(pool, 'select * from pdf_jobs where id = $1', [id]) : undefined;
  const file = r && live(r) ? await storage.get(r.file_key) : null;
  if (file) return { file: file.body };
  return { html: page(t('pdf.expiredTitle'), `<h1>${esc(t('pdf.expiredTitle'))}</h1><p>${esc(t('pdf.expiredBody'))}</p>`) };
}

export async function cleanPdfs() {
  for (const r of await rows(pool, 'select id, user_id from pdf_jobs where file_key is not null and expires_at < now()')) {
    await storage.removePrefix(prefix(r));
    await pool.query('update pdf_jobs set file_key = null where id = $1', [r.id]);
  }
}
