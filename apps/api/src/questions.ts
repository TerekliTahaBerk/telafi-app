import { randomUUID } from 'node:crypto';
import {
  answerSrs, type AttemptInput, type ConfirmInput, type Exam, findTopic, initialSrs, lettersFor, LIMITS, localDay,
  LOW_CONFIDENCE, type Letter, type Option, type Question, type QuestionSync, type SrsState, subjectLabel,
} from '@telafi/shared';
import type { PoolClient } from 'pg';
import sharp from 'sharp';
import { assertAiAllowed } from './access.ts';
import { aiCallsLeft, jobFailed } from './ai.ts';
import { signedFileUrl } from './crypto.ts';
import { type Db, lockUser, one, pool, rows, tx } from './db.ts';
import { ApiFail } from './errors.ts';
import { renderMath } from './latex.ts';
import { log } from './log.ts';
import { normalizePhoto, PHOTO_EDGE } from './photo.ts';
import { reportCaught, type ServerProblem } from './problems.ts';
import { enqueue } from './queue.ts';
import { explainQuestion, progressOf, readPhoto } from './reading.ts';
import { storage, userPrefix } from './storage.ts';
import { MONTH_START, plan } from './users.ts';

type Row = Record<string, any>;
/** jsonb anahtar sırasını değiştirir; metin karşılaştırması yanıltır. */
const sameOptions = (a: Option[], b: Option[]) => a.length === b.length && a.every((o, i) => o.letter === b[i]!.letter && o.text === b[i]!.text);
const mathOf = (q: { text: string; options: Option[] }) => renderMath([q.text, ...q.options.map((o) => o.text)]);
export const questionPrefix = (userId: string, id: string) => `${userPrefix(userId)}q/${id}/`;

const toQuestion = (r: Row): Question => ({
  id: r.id, clientId: r.client_id, status: r.status, failure: r.failure, exam: r.exam, topicId: r.topic_id,
  text: r.text, options: r.options, math: r.math, hasFigure: r.has_figure, confidence: r.confidence, missing: r.missing, unsure: r.unsure,
  photoUrl: r.photo_key ? signedFileUrl(r.photo_key) : null,
  yourAnswer: r.your_answer, correctAnswer: r.correct_answer, reason: r.reason, note: r.note,
  explanation: r.explanation, hint: r.hint, explanationStatus: r.explanation_status,
  stage: r.stage, filled: r.filled, dueOn: r.due_on,
  createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(),
});

export async function getQuestion(db: Db, userId: string, id: string) {
  const r = await one(db, 'select * from questions where id = $1 and user_id = $2', [id, userId]);
  if (!r) throw new ApiFail('not_found');
  return toQuestion(r);
}

export async function syncQuestions(userId: string, since: Date | null): Promise<QuestionSync> {
  // Aynı anda yazılan satır kaçmasın diye pencere iki dakika geriye uzar; tekrar gelen satır zararsızdır.
  const at = (await one<{ at: Date }>(pool, 'select now() as at'))!.at;
  const changed = await rows(pool, `select * from questions where user_id = $1 and ($2::timestamptz is null or updated_at >= $2::timestamptz - interval '2 minutes') order by created_at desc`, [userId, since]);
  const ids = await rows<{ id: string }>(pool, 'select id from questions where user_id = $1', [userId]);
  return { at: at.toISOString(), ids: ids.map((r) => r.id), questions: changed.map(toQuestion) };
}

/** Bu ay kullanılan hak ve okunmayı bekleyenler birlikte sayılır; kilit altında çağrılmalı. */
async function assertQuestionQuota(c: PoolClient, userId: string, exceptId?: string) {
  const p = await plan(c, userId);
  const n = await one<{ n: number }>(c, `select
    (select count(*) from usage_events where user_id = $1 and kind = 'question' and at >= ${MONTH_START} and ref is distinct from $2::uuid)::int
    + (select count(*) from questions where user_id = $1 and status in ('queued','reading') and id is distinct from $2::uuid)::int as n`, [userId, exceptId ?? null]);
  if (n!.n >= p.questions) throw new ApiFail('quota_questions');
}
const useQuestion = (c: PoolClient, userId: string, id: string) =>
  c.query("insert into usage_events (user_id, kind, ref) values ($1, 'question', $2) on conflict (kind, ref) do nothing", [userId, id]);

const assertAiLeft = async (userId: string) => {
  if (!(await aiCallsLeft(pool, userId))) throw new ApiFail('rate_limited');
};

export async function uploadQuestion(userId: string, clientId: string, file: Buffer): Promise<Question> {
  // Aynı fotoğraf bağlantı kopup yeniden gelirse ikinci soru açılmaz.
  const existing = await one(pool, 'select * from questions where user_id = $1 and client_id = $2', [userId, clientId]);
  if (existing) return toQuestion(existing);
  await assertAiAllowed(pool, userId);
  await assertAiLeft(userId);
  const u = await one<{ exam: Exam | null }>(pool, 'select exam from users where id = $1', [userId]);
  if (!u?.exam) throw new ApiFail('bad_request', 'exam');
  const photo = await normalizePhoto(file);
  const row = await tx(async (c) => {
    await lockUser(c, userId);
    const again = await one(c, 'select * from questions where user_id = $1 and client_id = $2', [userId, clientId]);
    if (again) return again;
    await assertQuestionQuota(c, userId);
    const r = await one(c, `insert into questions (user_id, client_id, exam) values ($1,$2,$3) returning id`, [userId, clientId, u.exam]);
    const key = `${questionPrefix(userId, r!.id)}foto.jpg`;
    await storage.put(key, photo.body, 'image/jpeg');
    return (await one(c, 'update questions set photo_key = $2 where id = $1 returning *', [r!.id, key]))!;
  });
  if (row.status === 'queued') await enqueue('read', { questionId: row.id });
  return toQuestion(row);
}

export async function retryQuestion(userId: string, id: string) {
  await assertAiAllowed(pool, userId);
  await assertAiLeft(userId);
  const row = await tx(async (c) => {
    await lockUser(c, userId);
    const q = await one(c, 'select * from questions where id = $1 and user_id = $2', [id, userId]);
    if (!q) throw new ApiFail('not_found');
    if (q.status !== 'failed' || !q.photo_key) throw new ApiFail('not_editable');
    await assertQuestionQuota(c, userId, id);
    return (await one(c, "update questions set status = 'queued', failure = null, updated_at = now() where id = $1 returning *", [id]))!;
  });
  await enqueue('read', { questionId: id });
  return toQuestion(row);
}

/** Kadraj düzeltildi: aynı soru yeni fotoğrafla baştan okunur. Hakkı daha önce düştüyse ikinci kez düşmez. */
export async function replacePhoto(userId: string, id: string, file: Buffer) {
  await assertAiAllowed(pool, userId);
  await assertAiLeft(userId);
  if (!(await one(pool, 'select 1 from questions where id = $1 and user_id = $2', [id, userId]))) throw new ApiFail('not_found');
  const photo = await normalizePhoto(file);
  const key = `${questionPrefix(userId, id)}foto-${randomUUID()}.jpg`;
  const { row, old } = await tx(async (c) => {
    await lockUser(c, userId);
    const q = await one(c, 'select status, photo_key from questions where id = $1 and user_id = $2', [id, userId]);
    if (!q) throw new ApiFail('not_found');
    if (q.status === 'active') throw new ApiFail('not_editable');
    await assertQuestionQuota(c, userId, id);
    await storage.put(key, photo.body, 'image/jpeg');
    return { old: q.photo_key as string | null, row: (await one(c, `update questions set status = 'queued', photo_key = $2, ${BLANK}, updated_at = now() where id = $1 returning *`, [id, key]))! };
  });
  if (old) await enqueue('purge-files', { prefix: old });
  await enqueue('read', { questionId: id });
  return toQuestion(row);
}

/** Okunana dair her şey silinir; yarım kalmış bir okumanın metni sonrakine karışmaz. */
const BLANK = "failure = null, topic_id = null, text = '', options = '[]', math = '{}', has_figure = false, figure_box = null, confidence = null, missing = '[]', unsure = '[]'";

/** Kuyruk işi. Hata olursa soru "okunamadı" olur ve haktan düşmez. */
export async function readJob(questionId: string) {
  const q = await one(pool, `update questions set status = 'reading', ${BLANK}, updated_at = now() where id = $1 and status in ('queued','reading') returning *`, [questionId]);
  if (!q) return;
  // Okuma sürerken kadraj düzeltildiyse fotoğraf değişmiştir; eskisinin sonucu hiçbir yere yazılmaz.
  const mine = "id = $1 and status = 'reading' and photo_key = $2";
  const at = [questionId, q.photo_key];
  const fail = (failure: string, missing: Letter[] = [], partial?: { text: string; options: Option[] }) => pool.query(
    `update questions set status = 'failed', ${BLANK.replace('failure = null', 'failure = $3').replace("text = '', options = '[]', math = '{}'", 'text = $4, options = $5, math = $6').replace("missing = '[]'", 'missing = $7')}, updated_at = now() where ${mine}`,
    [...at, failure, partial?.text ?? '', JSON.stringify(partial?.options ?? []), JSON.stringify(partial ? mathOf(partial) : {}), JSON.stringify(missing)]);
  let saving: Promise<unknown> = Promise.resolve();
  let step = 0;
  /** Metin ve şıklar bittikçe yazılır; ekrandaki adımlar bunlardan ilerler. */
  const onText = (soFar: string) => {
    const p = progressOf(soFar, q.exam);
    const next = !p ? 0 : p.options ? 2 : 1;
    if (!p || next <= step) return;
    step = next;
    const part = { text: p.text, options: p.options ?? [] };
    saving = saving.then(() => pool.query(`update questions set text = $3, options = $4, math = $5, updated_at = now() where ${mine}`, [...at, part.text, JSON.stringify(part.options), JSON.stringify(mathOf(part))]))
      .catch((e: Error) => log('warn', 'progress_failed', { message: e.message }));
  };
  try {
    const file = await storage.get(q.photo_key);
    if (!file) return void (await fail('unreadable'));
    const meta = await sharp(file.body).metadata();
    const r = await readPhoto(q.user_id, q.exam, { body: file.body, width: meta.width ?? PHOTO_EDGE, height: meta.height ?? PHOTO_EDGE }, undefined, onText).finally(() => saving);
    if (!r.ok) return void (await fail(r.failure, r.missing, r.partial));
    await tx(async (c) => {
      await lockUser(c, q.user_id);
      const done = await one(c, `update questions set status = 'review', failure = null, topic_id = $3, text = $4, options = $5, math = $6,
        has_figure = $7, figure_box = $8, confidence = $9, unsure = $10, updated_at = now() where ${mine} returning id`,
        [...at, r.topicId, r.text, JSON.stringify(r.options), JSON.stringify(mathOf(r)), r.figure !== null, r.figure && JSON.stringify(r.figure), r.confidence, JSON.stringify(r.unsure)]);
      // Kullanıcı bu arada soruyu sildiyse hak da düşmez.
      if (done) await useQuestion(c, q.user_id, questionId);
    });
  } catch (e) {
    log('error', 'read_failed', { question: questionId, message: (e as Error).message });
    await jobFailed('read', e, q.user_id);
    await fail('temporary');
  }
}

export async function replay(c: PoolClient, userId: string, id: string) {
  const q = (await one(c, 'select q.confirmed_at, u.time_zone from questions q join users u on u.id = q.user_id where q.id = $1 and q.user_id = $2', [id, userId]))!;
  let s: SrsState = initialSrs(localDay(q.confirmed_at, q.time_zone));
  for (const a of await rows(c, 'select correct, at from attempts where question_id = $1 order by at, id', [id]))
    s = answerSrs(s, a.correct, localDay(a.at, q.time_zone));
  await c.query('update questions set stage = $2, filled = $3, due_on = $4, updated_at = now() where id = $1', [id, s.stage, s.filled, s.dueOn]);
}

/** Okunan sorunun onayı ve defterdeki sorunun düzeltmesi. */
export const confirmQuestion = (userId: string, id: string, input: ConfirmInput) =>
  saveQuestion(userId, input, (c) => one(c, 'select * from questions where id = $1 and user_id = $2', [id, userId]));

/** Fotoğrafı olmayan soru; yapay zekâ izni istemez. Aynı kayıt yeniden gelirse ikinci soru açılmaz. */
export async function writeQuestion(userId: string, clientId: string, input: ConfirmInput) {
  return saveQuestion(userId, input, async (c) =>
    (await one(c, 'select * from questions where user_id = $1 and client_id = $2', [userId, clientId]))
    ?? one(c, "insert into questions (user_id, client_id, exam, status) values ($1, $2, $3, 'failed') returning *", [userId, clientId, input.exam]));
}

/** `find` kullanıcının kilidi altında çalışır; kayıt tutmazsa açtığı soru da geri alınır. */
async function saveQuestion(userId: string, input: ConfirmInput, find: (c: PoolClient) => Promise<Row | undefined>) {
  const path = findTopic(input.topicId);
  const letters = lettersFor(input.exam);
  if (path?.exam !== input.exam) throw new ApiFail('bad_request', 'topicId');
  if (input.options.length !== letters.length || input.options.some((o, i) => o.letter !== letters[i])) throw new ApiFail('bad_request', 'options');
  if (!letters.includes(input.correctAnswer) || (input.yourAnswer && !letters.includes(input.yourAnswer))) throw new ApiFail('bad_request', 'answer');
  if (input.yourAnswer === input.correctAnswer) throw new ApiFail('bad_request', 'yourAnswer');
  const math = renderMath([input.text, ...input.options.map((o) => o.text)]);
  const explain = await assertAiAllowed(pool, userId).then(() => aiCallsLeft(pool, userId), () => false);
  const { id, needs } = await tx(async (c) => {
    await lockUser(c, userId);
    const q = await find(c);
    if (!q) throw new ApiFail('not_found');
    const id: string = q.id;
    if (!['review', 'failed', 'active'].includes(q.status)) throw new ApiFail('not_editable');
    // Okunamayan soruyu elle yazmak da deftere bir soru ekler.
    if (q.status === 'failed') { await assertQuestionQuota(c, userId, id); await useQuestion(c, userId, id); }
    // Neden değişince açıklama yeniden yazılır; yazılamayacaksa eskisi durur.
    const same = q.status === 'active' && q.text === input.text && sameOptions(q.options, input.options)
      && q.correct_answer === input.correctAnswer && q.your_answer === input.yourAnswer && (q.reason === input.reason || !explain) && q.explanation_status === 'ready';
    // Kullanıcı metni baştan sona gördü; düzelttiği metin artık onun onayıdır.
    const touched = q.text !== input.text || !sameOptions(q.options, input.options);
    await c.query(`update questions set status = 'active', failure = null, missing = '[]', unsure = '[]', exam = $2, topic_id = $3, text = $4, options = $5, math = $6,
      your_answer = $7, correct_answer = $8, reason = $9, note = $10, confirmed_at = coalesce(confirmed_at, now()),
      confidence = case when $11 then greatest(confidence, $12) else confidence end,
      explanation = case when $13 then explanation end, hint = case when $13 then hint end, explanation_status = $14, updated_at = now() where id = $1`,
      [id, input.exam, input.topicId, input.text, JSON.stringify(input.options), JSON.stringify(math), input.yourAnswer, input.correctAnswer, input.reason, input.note,
        touched && input.options.every((o) => o.text), LOW_CONFIDENCE, same, same ? 'ready' : explain ? 'pending' : 'none']);
    await c.query('update attempts set correct = coalesce(answer = $2, false) where question_id = $1', [id, input.correctAnswer]);
    await replay(c, userId, id);
    return { id, needs: !same && explain };
  });
  if (needs) await enqueue('explain', { questionId: id });
  return getQuestion(pool, userId, id);
}

export async function explainJob(questionId: string) {
  const q = await one(pool, "select q.* from questions q where q.id = $1 and q.status = 'active' and q.explanation_status = 'pending'", [questionId]);
  const path = findTopic(q?.topic_id);
  if (!q || !path) return;
  // İş sürerken soru değiştiyse eski açıklama üstüne yazılmaz: yeni iş kendi açıklamasını yazar.
  const save = (status: string, explanation: string | null, hint: string | null) => pool.query(
    `update questions set explanation_status = $2, explanation = $3, hint = $4, math = math || $5::jsonb, updated_at = now()
     where id = $1 and explanation_status = 'pending' and text = $6 and correct_answer = $7 and your_answer is not distinct from $8 and reason = $9`,
    [questionId, status, explanation, hint, JSON.stringify(renderMath([explanation ?? '', hint ?? ''])), q.text, q.correct_answer, q.your_answer, q.reason]);
  try {
    const file = q.has_figure && q.photo_key ? await storage.get(q.photo_key) : null;
    const r = await explainQuestion(q.user_id, {
      text: q.text, options: q.options, correct: q.correct_answer as Letter, yours: q.your_answer, reason: q.reason,
      topicName: `${subjectLabel(path)}, ${path.topic.name}`, figure: file?.body ?? null,
    });
    // Model başka bir şıkka vardıysa ya da çözemediyse yanlış bir açıklama göstermektense söylemek daha dürüst.
    if (r.solved !== q.correct_answer) return void (await save(r.solved === null ? 'failed' : 'mismatch', null, null));
    await save('ready', r.explanation.trim().slice(0, 600), r.hint.trim().slice(0, 300));
  } catch (e) {
    log('error', 'explain_failed', { question: questionId, message: (e as Error).message });
    await jobFailed('explain', e, q.user_id);
    await save('failed', null, null);
  }
}

/** Süreç yarıda ölürse ya da kuyruğa yazılamazsa iş sonsuza dek beklemesin; kullanıcı yeniden deneyebilsin. */
export async function failStuck() {
  const old = "< now() - interval '30 minutes'";
  const stuck: [ServerProblem, string][] = [
    ['read', `update questions set status = 'failed', failure = 'temporary', updated_at = now() where status in ('queued','reading') and updated_at ${old} returning user_id`],
    ['explain', `update questions set explanation_status = 'failed', updated_at = now() where explanation_status = 'pending' and updated_at ${old} returning user_id`],
    ['pdf', `update pdf_jobs set status = 'failed' where status = 'queued' and created_at ${old} returning user_id`],
  ];
  for (const [kind, sql] of stuck) for (const r of await rows(pool, sql)) await reportCaught(kind, 'Yarım kaldı, 30 dakikada bitmedi', { userId: r.user_id });
}

export async function deleteQuestion(userId: string, id: string) {
  const r = await pool.query('delete from questions where id = $1 and user_id = $2', [id, userId]);
  if (!r.rowCount) throw new ApiFail('not_found');
  await enqueue('purge-files', { prefix: questionPrefix(userId, id) });
}

/** Çevrimdışı çözülenler toplu gelir. Aynı cevap iki kez gelirse sayılmaz, takvim bütün cevaplardan yeniden kurulur. */
export async function addAttempts(userId: string, list: AttemptInput[]) {
  const touched = await tx(async (c) => {
    await lockUser(c, userId);
    const ids = new Set<string>();
    for (const a of list) {
      const r = await c.query(
        `insert into attempts (user_id, question_id, client_id, answer, correct, at)
         select $1, q.id, $3, $4, coalesce(q.correct_answer = $4, false), greatest(least($5::timestamptz, now()), q.confirmed_at)
         from questions q where q.id = $2 and q.user_id = $1 and q.status = 'active'
         on conflict (user_id, client_id) do nothing`, [userId, a.questionId, a.clientId, a.answer, a.at]);
      if (r.rowCount) ids.add(a.questionId);
    }
    for (const id of ids) await replay(c, userId, id);
    return list.map((a) => a.questionId);
  });
  return (await rows(pool, 'select * from questions where user_id = $1 and id = any($2::uuid[])', [userId, touched])).map(toQuestion);
}
