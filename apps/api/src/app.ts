import { APP_PROBLEMS, type ApiError, isTrackOf, PAGES, PROBLEMS_PER_REPORT, zAttempt, zConfirm, zEmail, zExam, zPdfRequest, zPurchase } from '@telafi/shared';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { routePath } from 'hono/route';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { touch } from './activity.ts';
import { logout, requestCode, sessionUser, verifyCode } from './auth.ts';
import { hash, keyState, verifyFileUrl } from './crypto.ts';
import { one, pool } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { exportZip } from './export.ts';
import { guardianAction, guardianPage } from './guardian.ts';
import { getInsight } from './insight.ts';
import { renderMath } from './latex.ts';
import { LEGAL_KINDS, legalPage } from './legal.ts';
import { limit } from './limit.ts';
import { log } from './log.ts';
import { mailReady } from './mail.ts';
import { getPdf, openPdfLink, requestPdf } from './pdf.ts';
import { appVersion, report, reportCaught } from './problems.ts';
import { addAttempts, confirmQuestion, deleteQuestion, getQuestion, replacePhoto, retryQuestion, syncQuestions, uploadQuestion, writeQuestion } from './questions.ts';
import { assertPanel, overview, problemDetail, problemList, userDetail, userList, zOverview, zProblem, zUser, zUsers } from './stats.ts';
import { storage } from './storage.ts';
import { addPurchase, storeNotification } from './store.ts';
import { deleteAccount, me, setAiConsent } from './users.ts';

export type Env = { Variables: { userId: string; token: string } };
export type Ctx = Context<Env>;

export async function body<T extends z.ZodType>(c: Ctx, schema: T): Promise<z.infer<T>> {
  const r = schema.safeParse(await c.req.json().catch(() => undefined));
  if (!r.success) throw new ApiFail('bad_request', r.error.issues.map((i) => i.path.join('.')).join(','));
  return r.data;
}
/** Traefik gerçek adresi listenin sonuna ekler; öncekileri istemci uydurabilir. */
const ip = (c: Ctx) => c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim() || 'yerel';
const tokenOf = (c: Ctx) => c.req.header('authorization')?.match(/^Bearer ([\w-]{20,100})$/)?.[1];
const zTimeZone = z.string().max(60).refine((tz) => {
  try { return Boolean(new Intl.DateTimeFormat('en', { timeZone: tz })); } catch { return false; }
});

const version = (c: Ctx) => appVersion(c.req.header('x-telafi-surum'), c.req.header('user-agent'));
/** Yol içinde numara ya da bağlantı anahtarı olabilir; yalnızca eşleşen kalıp yazılır. */
const where = (c: Ctx) => ({ place: `${c.req.method} ${routePath(c, -1)}`, userId: c.get('userId'), version: version(c) });
/** Bunları uygulama kendisi doğru göndermeliydi; oturumlu bir istekte görülmesi uygulamada bir hata demektir. */
const OUR_FAULT = ['bad_request', 'photo_invalid'];

export const app = new Hono<Env>();
app.use(secureHeaders({ contentSecurityPolicy: { defaultSrc: ["'none'"], styleSrc: ["'unsafe-inline'"], imgSrc: ["'self'", 'data:'], fontSrc: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"], baseUri: ["'none'"] } }));
app.onError(async (e, c) => {
  if (e instanceof ApiFail) {
    if (c.get('userId') && OUR_FAULT.includes(e.code)) await report({ source: 'server', kind: 'rejected', message: e.message, ...where(c) });
    return c.json({ error: e.code, message: e.message } satisfies ApiError, e.status as 400);
  }
  log('error', 'unhandled', { method: c.req.method, message: e.message, stack: e.stack?.split('\n').slice(1, 4).join(' | ') });
  await reportCaught('request', e, where(c));
  return c.json({ error: 'server' } satisfies ApiError, 500);
});
app.notFound((c) => c.json({ error: 'not_found' } satisfies ApiError, 404));

app.get('/health', async (c) => {
  const check = async (fn: () => Promise<unknown>) => fn().then(() => 'ok' as const, () => 'error' as const);
  const [db, files] = await Promise.all([check(() => pool.query('select 1')), check(() => storage.check())]);
  const ok = db === 'ok' && files === 'ok';
  return c.json({ ok, db, storage: files, mail: mailReady ? 'ready' : 'missing', ai: env.ANTHROPIC_API_KEY ? 'ready' : 'missing', apple: env.APPLE_IAP_KEY_ID && env.APPLE_ISSUER_ID ? keyState(env.APPLE_IAP_KEY) : 'missing', version: process.env.SOURCE_COMMIT?.slice(0, 7) || 'dev' }, ok ? 200 : 503);
});

const small = bodyLimit({ maxSize: 64 * 1024, onError: () => { throw new ApiFail('bad_request'); } });
app.use('/v1/auth/*', small);
app.use('/veli/*', small);

app.post('/v1/auth/code', async (c) => {
  const b = await body(c, z.object({ email: zEmail }));
  await requestCode(b.email, ip(c));
  return c.json({ ok: true });
});
app.post('/v1/auth/verify', async (c) => {
  const b = await body(c, z.object({ email: zEmail, code: z.string().regex(/^\d{6,12}$/), timeZone: zTimeZone.catch('Europe/Istanbul') }));
  const { token, userId } = await verifyCode(b.email, b.code, ip(c), b.timeZone);
  return c.json({ token, me: await me(pool, userId) });
});

app.get('/veli/:token', async (c) => {
  const r = await guardianPage(c.req.param('token'));
  return c.html(r.html, r.status);
});
app.post('/veli/:token', async (c) => {
  const r = await guardianAction(c.req.param('token'), await c.req.parseBody());
  return c.html(r.html, r.status);
});

const PDF_NAME = { 'content-disposition': 'inline; filename="telafi-kitapcigi.pdf"' };
/** Depodaki fotoğraf ya da PDF. İmza kullanıcıya özel üretilir ve en çok 30 dakika yaşar. */
app.get('/dosya/:key', async (c) => {
  const key = verifyFileUrl(c.req.param('key'), c.req.query('e') ?? '', c.req.query('s') ?? '');
  const file = key && (await storage.get(key));
  if (!file) throw new ApiFail('not_found');
  const name: Record<string, string> = file.type === 'application/pdf' ? PDF_NAME : {};
  return c.body(new Uint8Array(file.body), 200, { 'content-type': file.type, 'cache-control': 'private, max-age=900', ...name });
});

/** Maildeki 7 günlük bağlantı. */
app.get('/kitapcik/:id/:sig', async (c) => {
  if (!z.uuid().safeParse(c.req.param('id')).success) throw new ApiFail('not_found');
  const r = await openPdfLink(c.req.param('id'), c.req.param('sig'));
  if (r.html) return c.html(r.html, 410);
  return c.body(new Uint8Array(r.file!), 200, { 'content-type': 'application/pdf', 'cache-control': 'private, no-store', ...PDF_NAME });
});

for (const kind of LEGAL_KINDS) {
  app.get(PAGES[kind], (c) => {
    c.header('cache-control', 'public, max-age=3600');
    return c.html(legalPage(kind));
  });
}
/** Alan adının kökünü açan kişi destek sayfasını görür. */
app.get('/', (c) => c.redirect(PAGES.support));

/** App Store Server Notifications V2. Hata kodu dönerse Apple yeniden gönderir. */
app.post('/apple/bildirim', bodyLimit({ maxSize: 256 * 1024 }), async (c) => {
  const b = await body(c, z.object({ signedPayload: z.string().max(200_000) }));
  await storeNotification(b.signedPayload);
  return c.json({ ok: true });
});

/** Kökten yönetim panelinin okuduğu istatistikler. İmza gövdeyi de kapsar; bu yüzden gövde önce metin olarak okunur. */
const forPanel = <T extends z.ZodType>(path: string, schema: T, answer: (b: z.infer<T>) => Promise<object>) =>
  app.post(path, small, async (c) => {
    const text = await c.req.text();
    assertPanel(path, text, c.req.header('x-telafi-zaman'), c.req.header('x-telafi-imza'));
    c.header('cache-control', 'no-store');
    return c.json(await answer(await body(c, schema)));
  });
forPanel('/yonetim/ozet', zOverview, (b) => overview(b.days));
forPanel('/yonetim/kullanicilar', zUsers, userList);
forPanel('/yonetim/kullanici', zUser, (b) => userDetail(b.id, b.days));
forPanel('/yonetim/hatalar', zOverview, (b) => problemList(b.days));
forPanel('/yonetim/hata', zProblem, (b) => problemDetail(b.id, b.days));

const zReported = z.object({
  kind: z.enum(APP_PROBLEMS), place: z.string().regex(/^[\w()[\]/.-]{1,80}$/).catch(''), message: z.string().min(1).max(4000), stack: z.string().max(20_000).catch(''),
  at: z.iso.datetime({ offset: true }).optional().catch(undefined), n: z.int().min(1).max(1000).catch(1),
});
/** Uygulamanın bildirdiği hatalar. Giriş ekranında da hata çıkabilir; bu yüzden oturum şart değildir. */
app.post('/v1/errors', small, async (c) => {
  await limit(`hata:${hash('rate', ip(c))}`, 30, 3600);
  const b = await body(c, z.object({ os: z.string().regex(/^[\w. ]{1,30}$/).catch(''), errors: z.array(z.unknown()).min(1).max(PROBLEMS_PER_REPORT) }));
  const token = tokenOf(c), userId = token ? await sessionUser(token) : undefined;
  for (const raw of b.errors) {
    const { data } = zReported.safeParse(raw);
    if (data) await report({ ...data, source: 'app', at: data.at ? new Date(data.at) : undefined, userId, version: version(c), os: b.os });
  }
  return c.json({ ok: true });
});

/** Buradan sonraki her /v1 yolu oturum ister. */
app.use('/v1/*', async (c, next) => {
  const token = tokenOf(c), userId = token && (await sessionUser(token));
  if (!userId) throw new ApiFail('unauthorized');
  c.set('userId', userId);
  c.set('token', token);
  await touch(userId);
  await next();
});
app.use('/v1/me', small);
app.use('/v1/me/*', small);

app.post('/v1/logout', async (c) => {
  await logout(c.get('token'));
  return c.json({ ok: true });
});
app.get('/v1/me', async (c) => c.json(await me(pool, c.get('userId'))));

app.patch('/v1/me', async (c) => {
  const id = c.get('userId');
  const b = await body(c, z.object({
    /** Eski sürümler dil ve doğum yılı da gönderir; ikisi de okunmaz. */
    locale: z.string().optional(), birthYear: z.int().optional(),
    timeZone: zTimeZone.optional(), exam: zExam.optional(), track: z.string().max(40).nullable().optional(),
  }).strict());
  const u = await one(pool, 'select exam from users where id = $1', [id]);
  const exam = b.exam ?? u!.exam;
  if (b.track && !(exam && isTrackOf(exam, b.track))) throw new ApiFail('bad_request', 'track');
  await pool.query(`update users set time_zone = coalesce($2, time_zone),
    track = case when $4 then $5 when $3::text is not null and $3 is distinct from exam then null else track end, exam = coalesce($3, exam) where id = $1`,
    [id, b.timeZone ?? null, b.exam ?? null, b.track !== undefined, b.track ?? null]);
  return c.json(await me(pool, id));
});
app.delete('/v1/me', async (c) => {
  await deleteAccount(c.get('userId'));
  return c.json({ ok: true });
});
/** Veli onayı kalktı. O ekranda kalmış eski bir uygulama takılmasın diye mail göndermeden yanıt verir. */
app.post('/v1/me/guardian', async (c) => c.json(await me(pool, c.get('userId'))));
app.put('/v1/me/ai-consent', async (c) => {
  const b = await body(c, z.object({ granted: z.boolean() }));
  await setAiConsent(c.get('userId'), b.granted);
  return c.json(await me(pool, c.get('userId')));
});

const id = (c: Ctx, name = 'id') => {
  const r = z.uuid().safeParse(c.req.param(name));
  if (!r.success) throw new ApiFail('not_found');
  return r.data;
};
app.use('/v1/questions/:id', small);
app.use('/v1/questions/:id/retry', small);
app.use('/v1/questions/manual/:clientId', small);
app.use('/v1/attempts', small);
app.use('/v1/math', small);
app.use('/v1/pdfs', small);
app.use('/v1/purchases', small);

app.get('/v1/questions', async (c) => {
  const since = z.iso.datetime({ offset: true }).optional().safeParse(c.req.query('since'));
  if (!since.success) throw new ApiFail('bad_request', 'since');
  return c.json(await syncQuestions(c.get('userId'), since.data ? new Date(since.data) : null));
});
const photoLimit = bodyLimit({ maxSize: 15 * 1024 * 1024, onError: () => { throw new ApiFail('photo_invalid'); } });
app.post('/v1/questions', photoLimit, async (c) => {
  await limit(`upload:${c.get('userId')}`, 120, 3600);
  const form = await c.req.formData().catch(() => undefined);
  const clientId = z.uuid().safeParse(form?.get('clientId'));
  const photo = form?.get('photo');
  if (!clientId.success || !photo || typeof photo === 'string') throw new ApiFail('bad_request');
  return c.json(await uploadQuestion(c.get('userId'), clientId.data, Buffer.from(await photo.arrayBuffer())), 201);
});
app.get('/v1/questions/:id', async (c) => c.json(await getQuestion(pool, c.get('userId'), id(c))));
app.put('/v1/questions/:id', async (c) => {
  const b = await body(c, zConfirm);
  await limit(`confirm:${c.get('userId')}`, 200, 3600);
  return c.json(await confirmQuestion(c.get('userId'), id(c), b));
});
app.put('/v1/questions/manual/:clientId', async (c) => {
  const b = await body(c, zConfirm);
  await limit(`confirm:${c.get('userId')}`, 200, 3600);
  return c.json(await writeQuestion(c.get('userId'), id(c, 'clientId'), b));
});
app.post('/v1/questions/:id/photo', photoLimit, async (c) => {
  await limit(`upload:${c.get('userId')}`, 120, 3600);
  const photo = (await c.req.formData().catch(() => undefined))?.get('photo');
  if (!photo || typeof photo === 'string') throw new ApiFail('bad_request');
  return c.json(await replacePhoto(c.get('userId'), id(c), Buffer.from(await photo.arrayBuffer())));
});
app.post('/v1/questions/:id/retry', async (c) => {
  await limit(`upload:${c.get('userId')}`, 120, 3600);
  return c.json(await retryQuestion(c.get('userId'), id(c)));
});
app.delete('/v1/questions/:id', async (c) => {
  await deleteQuestion(c.get('userId'), id(c));
  return c.json({ ok: true });
});
app.post('/v1/attempts', async (c) => {
  const b = await body(c, z.object({ attempts: z.array(z.unknown()).min(1).max(200) }));
  // Uygulama, reddedilen paketteki bütün cevapları telefondan siler; tek bozuk kayıt sağlamları götürmesin.
  const attempts = b.attempts.flatMap((a) => zAttempt.safeParse(a).data ?? []);
  const dropped = b.attempts.length - attempts.length;
  if (dropped) {
    log('warn', 'attempts_dropped', { n: dropped });
    if (attempts.length) await report({ source: 'server', kind: 'rejected', message: 'attempts', n: dropped, ...where(c) });
  }
  if (!attempts.length) throw new ApiFail('bad_request', 'attempts');
  return c.json({ questions: await addAttempts(c.get('userId'), attempts) });
});
/** Onay ekranında düzeltilen metnin matematiğini çizer. Modele gitmez. */
app.post('/v1/math', async (c) => {
  const b = await body(c, z.object({ texts: z.array(z.string().max(6000)).max(8) }));
  await limit(`math:${c.get('userId')}`, 1000, 3600);
  return c.json({ math: renderMath(b.texts) });
});

app.get('/v1/insight', async (c) => c.json(await getInsight(c.get('userId'))));

app.post('/v1/pdfs', async (c) => {
  const b = await body(c, zPdfRequest);
  await limit(`pdf:${c.get('userId')}`, 20, 3600);
  return c.json(await requestPdf(c.get('userId'), b), 201);
});
app.get('/v1/pdfs/:id', async (c) => c.json(await getPdf(c.get('userId'), id(c))));

app.post('/v1/purchases', async (c) => {
  const b = await body(c, zPurchase);
  await limit(`purchase:${c.get('userId')}`, 60, 3600);
  await addPurchase(c.get('userId'), b.jws);
  return c.json(await me(pool, c.get('userId')));
});

app.get('/v1/me/export', async (c) => {
  await limit(`export:${c.get('userId')}`, 10, 86400);
  return c.body(await exportZip(c.get('userId')), 200, { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="telafi-verilerim.zip"', 'cache-control': 'no-store' });
});
