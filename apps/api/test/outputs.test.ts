import { mkdirSync, writeFileSync } from 'node:fs';
import { PAGES } from '@telafi/shared';
import { unzipSync } from 'fflate';
import { beforeEach, describe, expect, it } from 'vitest';
import { getInsight, insightJob } from '../src/insight.ts';
import { cleanPdfs, pdfJob, pdfMailJob } from '../src/pdf.ts';
import { storage } from '../src/storage.ts';
import { addQuestion, app, asked, call, goodRead, jobs, mails, model, pool, ready, readJob, upload } from './helpers.ts';

beforeEach(() => { asked.length = 0; jobs.length = 0; model.reply = () => ({ output: goodRead }); });
const plus = (id: string) => pool.query("insert into subscriptions values ($1,$2,'p','Sandbox', now() + interval '10 days', null, true, now())", [crypto.randomUUID(), id]);
const path = (url: string) => url.replace('http://telafi.test', '');
const raw = async (url: string, token?: string) => app.request(url, { headers: token ? { authorization: `Bearer ${token}` } : {} });

describe('içgörü', () => {
  it('beş sorudan önce modele gitmez; sonra sayılar koddan, cümle modelden gelir', async () => {
    const u = await ready('icgoru@telafi.test');
    for (let i = 0; i < 4; i++) await addQuestion(u.token);
    expect(await getInsight(u.id)).toMatchObject({ enough: false, sentence: null, stats: { total: 4 } });
    await addQuestion(u.token, { reason: 'dikkat' });
    jobs.length = 0; asked.length = 0;
    const first = await getInsight(u.id);
    expect(first).toMatchObject({ enough: true, sentence: null, subjects: [], stats: { total: 5, reasons: { islem: 4, dikkat: 1, bilgi: 0, sure: 0 }, topics: [{ topicId: goodRead.topicId, open: 5, filled: 0, total: 5 }], recovered: null } });
    await getInsight(u.id);
    expect(jobs).toEqual([{ name: 'insight', data: { userId: u.id } }]);
    model.reply = () => ({ output: { sentence: 'Yolu biliyorsun, hesapta kaçırıyorsun.', subjects: [{ subjectId: 'tyt-matematik', sentence: 'Ücretsizde gösterilmez.' }] } });
    await insightJob(u.id);
    expect(JSON.stringify(asked)).not.toContain('icgoru@');
    expect(await getInsight(u.id)).toMatchObject({ sentence: 'Yolu biliyorsun, hesapta kaçırıyorsun.', subjects: [] });
  });
  it('Plus ders ders ipucu alır; modelin yazdığı sayı ve uydurma ders gösterilmez', async () => {
    const u = await ready('icgoru-plus@telafi.test');
    await plus(u.id);
    for (let i = 0; i < 5; i++) await addQuestion(u.token);
    const subjectId = (await import('@telafi/shared')).findTopic(goodRead.topicId)!.subject.id;
    model.reply = () => ({ output: { sentence: 'Yanlışlarının %80’i işlem hatası.', subjects: [{ subjectId, sentence: 'Problemlerde ara adımları yaz.' }, { subjectId: 'uydurma', sentence: 'x' }] } });
    await getInsight(u.id);
    await insightJob(u.id);
    expect(await getInsight(u.id)).toMatchObject({ sentence: null, subjects: [{ subjectId, sentence: 'Problemlerde ara adımları yaz.' }] });
  });
  it('izin yoksa sayılar görünür, model çağrılmaz', async () => {
    const u = await ready('icgoru-izinsiz@telafi.test');
    for (let i = 0; i < 5; i++) await addQuestion(u.token);
    await call('PUT', '/v1/me/ai-consent', { token: u.token, json: { granted: false } });
    jobs.length = 0; asked.length = 0;
    expect((await call('GET', '/v1/insight', { token: u.token })).json).toMatchObject({ enough: true, sentence: null });
    await insightJob(u.id);
    expect([jobs.length, asked.length]).toEqual([0, 0]);
  });
});

describe.skipIf(!process.env.CHROMIUM_PATH)('PDF', () => {
  const ask = (token: string, over: object = {}) => call('POST', '/v1/pdfs', { token, json: { topicIds: [goodRead.topicId], ...over } });
  it('dizilir, imzalı bağlantıyla açılır, mail gider, ayda bir hak düşer, süresi dolunca silinir', async () => {
    const u = await ready('pdf@telafi.test');
    for (let i = 0; i < 7; i++) await addQuestion(u.token);
    const filled = await addQuestion(u.token);
    await call('POST', '/v1/attempts', { token: u.token, json: { attempts: [{ questionId: filled.id, clientId: crypto.randomUUID(), answer: 'C', at: new Date().toISOString() }] } });
    // Şekilli ve okunması şüpheli birer soru.
    model.reply = () => ({ output: { ...goodRead, figure: { left: 100, top: 100, right: 500, bottom: 400 } } });
    const fig = await addQuestion(u.token);
    model.reply = () => ({ output: { ...goodRead, confidence: 0.4 } });
    await addQuestion(u.token);
    expect(fig.hasFigure).toBe(true);
    jobs.length = 0;
    const [a, b] = await Promise.all([ask(u.token), ask(u.token)]);
    expect([a.status, b.status].sort()).toEqual([201, 402]);
    const job = (a.status === 201 ? a : b).json;
    expect(job).toMatchObject({ status: 'queued', count: 9, url: null });
    expect(job.ready).toBe(0);
    await pdfJob(job.id);
    const done = (await call('GET', `/v1/pdfs/${job.id}`, { token: u.token })).json;
    expect([done.status, done.ready]).toEqual(['done', 9]);
    const file = await raw(path(done.url));
    expect(file.headers.get('content-type')).toBe('application/pdf');
    const bytes = Buffer.from(await file.arrayBuffer());
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    mkdirSync('tmp', { recursive: true });
    writeFileSync('tmp/ornek-kitapcik.pdf', bytes);

    expect(jobs.at(-1)).toEqual({ name: 'pdf-mail', data: { pdfId: job.id } });
    await pdfMailJob(job.id);
    await pdfMailJob(job.id);
    const mail = mails.filter((m) => m.to === 'pdf@telafi.test' && m.idempotencyKey);
    expect(mail.length).toBe(1);
    expect(mail[0]!.subject).toBe('9 soruluk kitapçığın hazır');
    const link = path(mail[0]!.html.match(/href="([^"]+kitapcik[^"]+)"/)![1]!);
    expect((await raw(link)).status).toBe(200);
    expect((await raw(link.slice(0, -3) + 'AAA')).status).toBe(410);

    const other = await ready('pdf-yabanci@telafi.test');
    expect((await call('GET', `/v1/pdfs/${job.id}`, { token: other.token })).status).toBe(404);
    expect((await call('GET', '/v1/me', { token: u.token })).json.usage).toMatchObject({ pdfs: 1, pdfLimit: 1 });
    expect((await ask(u.token)).json.error).toBe('quota_pdf');

    await pool.query("update pdf_jobs set expires_at = now() - interval '1 minute' where id = $1", [job.id]);
    expect((await raw(link)).status).toBe(410);
    await cleanPdfs();
    expect(await storage.get(`u/${u.id}/pdf/${job.id}/kitapcik.pdf`)).toBeNull();
  }, 40_000);
  it('açık sorusu olmayan konuda iş açılmaz ve hak düşmez', async () => {
    const u = await ready('pdf-bos@telafi.test');
    expect((await ask(u.token)).status).toBe(400);
    expect((await call('GET', '/v1/me', { token: u.token })).json.usage.pdfs).toBe(0);
  });
  it('Plus günde en çok on kitapçık ister', async () => {
    const u = await ready('pdf-plus@telafi.test');
    await plus(u.id);
    await addQuestion(u.token);
    await pool.query("insert into usage_events (user_id, kind, ref) select $1, 'pdf', gen_random_uuid() from generate_series(1, 9)", [u.id]);
    expect((await ask(u.token)).status).toBe(201);
    expect((await ask(u.token)).json.error).toBe('quota_pdf');
  });
});

it('veri indirme bütün soruları ve fotoğrafları verir, sır taşımaz', async () => {
  const u = await ready('indir@telafi.test');
  const a = await addQuestion(u.token, { note: 'Kendi notum' });
  const b = (await upload(u.token)).json;
  await readJob(b.id);
  const other = await ready('indir-baska@telafi.test');
  await addQuestion(other.token, { note: 'Başkasının notu' });
  const r = await raw('/v1/me/export', u.token);
  expect(r.headers.get('content-type')).toBe('application/zip');
  const files = unzipSync(new Uint8Array(await r.arrayBuffer()));
  expect(Object.keys(files).sort()).toEqual([`fotograflar/${a.id}.jpg`, `fotograflar/${b.id}.jpg`, 'telafi-verilerim.json'].sort());
  const text = new TextDecoder().decode(files['telafi-verilerim.json']);
  expect(JSON.parse(text)).toMatchObject({ hesap: { email: 'indir@telafi.test' }, sorular: [{ note: 'Kendi notum' }, {}] });
  expect(text).not.toMatch(/Başkasının|token|hash/);
});

it('hukuki sayfalar açılır; eski uygulamanın dil isteği yok sayılır', async () => {
  for (const path of Object.values(PAGES)) for (const url of [path, `${path}?dil=ar`]) {
    const r = await app.request(url, { headers: { 'accept-language': 'de' } });
    expect([r.status, (await r.text()).includes('<html lang="tr">')]).toEqual([200, true]);
  }
  expect((await app.request('/')).headers.get('location')).toBe(PAGES.support);
});
it('eski uygulamanın gönderdiği dil bilgisi girişi ve hesabı bozmaz', async () => {
  const r = await call('POST', '/v1/auth/code', { json: { email: 'eski-uygulama@telafi.test', locale: 'de' } });
  expect(r.status).toBe(200);
  expect(mails.at(-1)!.subject).toBe('Telafi giriş kodun');
  const u = await ready('eski-hesap@telafi.test');
  expect((await call('PATCH', '/v1/me', { token: u.token, json: { locale: 'de', timeZone: 'Europe/Berlin' } })).status).toBe(200);
});
