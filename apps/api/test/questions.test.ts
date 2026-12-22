import sharp from 'sharp';
import { beforeEach, describe, expect, it } from 'vitest';
import { AI_CALLS_PER_MONTH } from '../src/ai.ts';
import { signedFileUrl } from '../src/crypto.ts';
import { cleanPhoto } from '../src/photo.ts';
import { readSystem, shapeRead } from '../src/reading.ts';
import { storage } from '../src/storage.ts';
import { HANDLERS } from '../src/worker.ts';
import { addQuestion, asked, call, explainJob, goodConfirm, goodRead, jobs, lastLink, model, photo, pool, readJob, ready, signIn, upload } from './helpers.ts';

beforeEach(() => {
  asked.length = 0;
  jobs.length = 0;
  model.reply = () => ({ output: goodRead });
});
const get = (token: string, id: string) => call('GET', `/v1/questions/${id}`, { token });
const path = (url: string) => url.replace('http://telafi.test', '');

describe('izin olmadan modele istek gitmez', () => {
  it('yapay zekâ izni yoksa fotoğraf da alınmaz', async () => {
    const u = await signIn('izinsiz@telafi.test', { birthYear: 2000, exam: 'YKS' });
    expect((await upload(u.token)).json.error).toBe('ai_consent_required');
    expect((await pool.query('select 1 from questions where user_id = $1', [u.id])).rowCount).toBe(0);
    expect([asked.length, jobs.length]).toEqual([0, 0]);
  });
  it('18 altında veli onayı gelmeden fotoğraf alınmaz, onaydan sonra alınır', async () => {
    const u = await ready('kucuk@telafi.test', { birthYear: new Date().getUTCFullYear() - 15, exam: 'LGS', track: '8-sinif' });
    expect((await upload(u.token)).json.error).toBe('guardian_required');
    await call('POST', '/v1/me/guardian', { token: u.token, json: { email: 'veli-soru@telafi.test' } });
    expect((await upload(u.token)).json.error).toBe('guardian_required');
    await call('POST', lastLink('veli-soru@telafi.test'), { form: { islem: 'onay', beyan: '1' } });
    const me = (await call('GET', '/v1/me', { token: u.token })).json;
    expect(me.guardian.status).toBe('approved');
    expect((await upload(u.token)).status).toBe(201);
  });
  it('yaşı bilinmeyen 18 altı sayılır', async () => {
    const u = await signIn('yassiz@telafi.test', { exam: 'YKS' });
    await call('PUT', '/v1/me/ai-consent', { token: u.token, json: { granted: true } });
    expect((await upload(u.token)).json.error).toBe('guardian_required');
  });
  it('yüklemeden sonra izin geri alınırsa kuyruktaki okuma ve açıklama da durur', async () => {
    const u = await ready('geri@telafi.test');
    const q = (await upload(u.token)).json;
    await call('PUT', '/v1/me/ai-consent', { token: u.token, json: { granted: false } });
    await readJob(q.id);
    expect(asked.length).toBe(0);
    expect((await get(u.token, q.id)).json).toMatchObject({ status: 'failed', failure: 'temporary' });
    await call('PUT', '/v1/me/ai-consent', { token: u.token, json: { granted: true } });
    const active = await addQuestion(u.token);
    const n = asked.length;
    await call('PUT', '/v1/me/ai-consent', { token: u.token, json: { granted: false } });
    await explainJob(active.id);
    expect(asked.length).toBe(n);
    expect((await call('PUT', `/v1/questions/${active.id}`, { token: u.token, json: { ...goodConfirm, reason: 'dikkat' } })).json.explanationStatus).toBe('none');
  });
});

describe('modele giden veri', () => {
  it('fotoğrafta EXIF, istekte e-posta ya da kimlik yok', async () => {
    const u = await ready('gizli-kisi@telafi.test');
    expect((await photo()).includes('GIZLI-AD')).toBe(true);
    const q = (await upload(u.token)).json;
    const stored = await storage.get(`u/${u.id}/q/${q.id}/foto.jpg`);
    const meta = await sharp(stored!.body).metadata();
    expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
    await readJob(q.id);
    await call('PUT', `/v1/questions/${q.id}`, { token: u.token, json: { ...goodConfirm, note: 'Annem Ayşe sordu' } });
    model.reply = () => ({ output: { solved: 'C', explanation: 'Dört üçte bir.', hint: 'Önce 3’e böl.' } });
    await explainJob(q.id);
    expect(asked.length).toBe(2);
    const sent = JSON.stringify(asked.map((r) => [r.system, r.content]));
    for (const secret of ['gizli-kisi', u.id, q.id, 'Annem Ayşe', 'GIZLI-AD']) expect(sent).not.toContain(secret);
  });
  it('konu listesi yalnızca seçilen sınavınki', () => {
    expect(readSystem('LGS')).toContain('A, B, C, D in order');
    expect(readSystem('LGS')).not.toContain('tyt-');
    expect(readSystem('YKS')).toContain('tyt-matematik-problemler | ');
  });
});

describe('okuma', () => {
  it('sonuç onaya düşer, LaTeX çizilir, hak bir azalır', async () => {
    const u = await ready('oku@telafi.test');
    const q = (await upload(u.token)).json;
    expect(q.status).toBe('queued');
    expect(jobs).toEqual([{ name: 'read', data: { questionId: q.id } }]);
    await readJob(q.id);
    const r = (await get(u.token, q.id)).json;
    expect(r).toMatchObject({ status: 'review', topicId: 'tyt-matematik-problemler', confidence: expect.closeTo(0.96), hasFigure: false });
    expect(r.math['\\frac{3}{4}'].svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="/);
    expect((await call('GET', '/v1/me', { token: u.token })).json.usage.questions).toBe(1);
  });
  it.each([
    ['okunamadı', { output: { ...goodRead, status: 'unreadable' } }, 'unreadable'],
    ['soru değil', { output: { ...goodRead, status: 'not_question' } }, 'not_question'],
    ['şemaya uymuyor', { output: { metin: 'x' } }, 'temporary'],
    ['reddedildi', { stop: 'refusal' }, 'temporary'],
    ['yarım kaldı', { stop: 'max_tokens', output: goodRead }, 'temporary'],
  ])('%s: haktan düşmez', async (name, reply, failure) => {
    const u = await ready(`hata-${failure}-${name.length}@telafi.test`);
    model.reply = () => reply;
    const q = (await upload(u.token)).json;
    await readJob(q.id);
    expect((await get(u.token, q.id)).json).toMatchObject({ status: 'failed', failure });
    expect((await call('GET', '/v1/me', { token: u.token })).json.usage.questions).toBe(0);
    model.reply = () => ({ output: goodRead });
    expect((await call('POST', `/v1/questions/${q.id}/retry`, { token: u.token })).json.status).toBe('queued');
    await readJob(q.id);
    expect((await get(u.token, q.id)).json.status).toBe('review');
  });
  it('aynı fotoğraf iki kez gelirse tek soru olur', async () => {
    const u = await ready('ikiz@telafi.test');
    const id = crypto.randomUUID();
    const [a, b] = await Promise.all([upload(u.token, id), upload(u.token, id)]);
    expect(a.json.id).toBe(b.json.id);
  });
  it('fotoğraf olmayan dosya reddedilir', async () => {
    const u = await ready('bozuk@telafi.test');
    expect((await upload(u.token, crypto.randomUUID(), Buffer.from('fotoğraf değil'))).json.error).toBe('photo_invalid');
  });
  it('SVG fotoğraf sayılmaz', async () => {
    const u = await ready('svg@telafi.test');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#eee"/></svg>');
    expect((await upload(u.token, undefined, svg)).json.error).toBe('photo_invalid');
  });
  it('bir aylık yapay zekâ tavanı dolunca modele istek gitmez', async () => {
    const u = await ready('tavan@telafi.test');
    const q = (await upload(u.token)).json;
    const active = await addQuestion(u.token);
    await pool.query(`insert into ai_calls (user_id, kind, model, input_tokens, output_tokens, cost_usd, ok)
      select $1, 'read', 'deneme', 1, 1, 0, false from generate_series(1, $2)`, [u.id, AI_CALLS_PER_MONTH.free]);
    asked.length = 0;
    expect((await upload(u.token)).json.error).toBe('rate_limited');
    await readJob(q.id);
    expect((await get(u.token, q.id)).json).toMatchObject({ status: 'failed', failure: 'temporary' });
    expect((await call('POST', `/v1/questions/${q.id}/retry`, { token: u.token })).json.error).toBe('rate_limited');
    const edited = await call('PUT', `/v1/questions/${active.id}`, { token: u.token, json: { ...goodConfirm, reason: 'dikkat' } });
    expect(edited.json).toMatchObject({ reason: 'dikkat', explanationStatus: 'none' });
    expect(asked.length).toBe(0);
  });
  it('yarıda kalan iş yarım saat sonra başarısız sayılır, yenisi beklemeye devam eder', async () => {
    const u = await ready('yarim@telafi.test');
    const [stuck, fresh] = [(await upload(u.token)).json, (await upload(u.token)).json];
    const active = await addQuestion(u.token);
    await pool.query("update questions set updated_at = now() - interval '31 minutes' where id = any($1::uuid[])", [[stuck.id, active.id]]);
    await HANDLERS.cleanup({});
    expect((await get(u.token, stuck.id)).json).toMatchObject({ status: 'failed', failure: 'temporary' });
    expect((await get(u.token, fresh.id)).json.status).toBe('queued');
    expect((await get(u.token, active.id)).json).toMatchObject({ status: 'active', explanationStatus: 'failed' });
  });
  it('matematik çizimi saatte sınırlıdır', async () => {
    const u = await signIn('matematik@telafi.test');
    const draw = () => call('POST', '/v1/math', { token: u.token, json: { texts: ['$x^2$'] } });
    expect((await draw()).status).toBe(200);
    await pool.query("insert into rate_events (key) select 'math:' || $1 from generate_series(1, 1000)", [u.id]);
    expect((await draw()).json.error).toBe('rate_limited');
  });
  it('ücretsizde 21. soru alınmaz; aynı anda gelenler de sınırı aşamaz, silmek hak kazandırmaz', async () => {
    const u = await ready('sinir@telafi.test');
    await pool.query("insert into usage_events (user_id, kind, ref) select $1, 'question', gen_random_uuid() from generate_series(1, 18)", [u.id]);
    const r = await Promise.all([1, 2, 3, 4].map(() => upload(u.token)));
    expect(r.map((x) => x.status).sort()).toEqual([201, 201, 402, 402]);
    const ok = r.find((x) => x.status === 201)!.json;
    await readJob(ok.id);
    expect((await call('DELETE', `/v1/questions/${ok.id}`, { token: u.token })).status).toBe(200);
    expect((await upload(u.token)).json.error).toBe('quota_questions');
  });
  it('yanıt sınavın kurallarına oturtulur', () => {
    const size = { width: 1000, height: 500 };
    const lgs = shapeRead({ ...goodRead, topicId: 'tyt-matematik-problemler' } as never, 'LGS', size);
    expect(lgs).toMatchObject({ ok: true, topicId: null, confidence: 0.5 });
    if (lgs.ok) expect(lgs.options.map((o) => o.letter).join('')).toBe('ABCD');
    expect(shapeRead({ ...goodRead, figure: { left: 100, top: 50, right: 600, bottom: 900 } } as never, 'YKS', size)).toMatchObject({ figure: { x: 0.1, y: 0.1, w: 0.5, h: 0.9 } });
    expect(shapeRead({ ...goodRead, figure: { left: 5, top: 5, right: 5, bottom: 5 } } as never, 'YKS', size)).toMatchObject({ figure: { x: 0, y: 0, w: 1, h: 1 } });
    const stem = (text: string) => (shapeRead({ ...goodRead, text } as never, 'YKS', size) as { text: string }).text;
    expect(stem('10. $3(x - 2) = 2x + 5$ ise $x$ kaçtır?')).toBe('$3(x - 2) = 2x + 5$ ise $x$ kaçtır?');
    expect(stem('7) 0,5 mol gaz kaç gramdır?')).toBe('0,5 mol gaz kaç gramdır?');
    for (const kept of ['1. Dünya Savaşı ne zaman başladı?', '19. yüzyılda ne oldu?', '3,5 kg elma', '12 $x$ kaçtır?']) expect(stem(kept)).toBe(kept);
  });
});

describe('onay ve tekrar', () => {
  it('geçersiz düzeltme reddedilir', async () => {
    const u = await ready('gecersiz@telafi.test');
    const q = (await upload(u.token)).json;
    const put = (x: object) => call('PUT', `/v1/questions/${q.id}`, { token: u.token, json: { ...goodConfirm, ...x } });
    expect((await put({})).json.error).toBe('not_editable');
    await readJob(q.id);
    for (const bad of [{ topicId: 'lgs-matematik-diger' }, { topicId: 'uydurma' }, { yourAnswer: 'C' }, { options: goodRead.options.slice(0, 4) }, { exam: 'LGS' }])
      expect((await put(bad)).status).toBe(400);
    expect((await put({ yourAnswer: null, reason: 'sure' })).json).toMatchObject({ status: 'active', yourAnswer: null, stage: 0, filled: false, explanationStatus: 'pending' });
  });
  it('açıklama hazır olur; model başka şıkka varırsa açıklama yazılmaz', async () => {
    const u = await ready('acikla@telafi.test', { locale: 'de' });
    const q = await addQuestion(u.token);
    model.reply = () => ({ output: { solved: 'C', explanation: 'Teile $12$ durch 3.', hint: 'Was ist ein Viertel?' } });
    await explainJob(q.id);
    expect(asked.at(-1)!.system).toContain('in German');
    const r = (await get(u.token, q.id)).json;
    expect(r).toMatchObject({ explanationStatus: 'ready', explanation: 'Teile $12$ durch 3.' });
    expect(r.math['12']).toBeTruthy();
    const other = await addQuestion(u.token);
    model.reply = () => ({ output: { solved: 'B', explanation: 'yanlış', hint: 'yanlış' } });
    await explainJob(other.id);
    expect((await get(u.token, other.id)).json).toMatchObject({ explanationStatus: 'mismatch', explanation: null, hint: null });
  });
  it('doğru cevap yuvarlağı doldurur, sonraki yanlış açar; aynı cevap iki kez sayılmaz', async () => {
    const u = await ready('tekrar@telafi.test');
    const q = await addQuestion(u.token);
    await pool.query("update questions set confirmed_at = now() - interval '10 days' where id = $1", [q.id]);
    const at = (d: number) => new Date(Date.now() - d * 86400e3).toISOString();
    const send = (attempts: object[]) => call('POST', '/v1/attempts', { token: u.token, json: { attempts } });
    const first = { questionId: q.id, clientId: crypto.randomUUID(), answer: 'C', at: at(8) };
    let r = (await send([first, first])).json.questions[0];
    expect(r).toMatchObject({ filled: true, stage: 1 });
    r = (await send([first])).json.questions[0];
    expect(r.stage).toBe(1);
    r = (await send([{ questionId: q.id, clientId: crypto.randomUUID(), answer: 'B', at: at(0) }])).json.questions[0];
    expect(r).toMatchObject({ filled: false, stage: 0 });
    // Çevrimdışı çözülüp geç gelen cevap doğru sıraya girer, sonucu değiştirmez.
    r = (await send([{ questionId: q.id, clientId: crypto.randomUUID(), answer: 'C', at: at(4) }])).json.questions[0];
    expect(r).toMatchObject({ filled: false, stage: 0 });
    // Doğru şık sonradan düzeltilirse geçmiş cevaplar yeniden değerlendirilir.
    r = (await call('PUT', `/v1/questions/${q.id}`, { token: u.token, json: { ...goodConfirm, correctAnswer: 'B' } })).json;
    expect(r.filled).toBe(true);
  });
  it('eşitleme yalnızca değişeni ve kalan kimlikleri verir', async () => {
    const u = await ready('esitle@telafi.test');
    const a = await addQuestion(u.token);
    const b = await addQuestion(u.token);
    await pool.query("update questions set updated_at = now() - interval '1 hour' where id = $1", [a.id]);
    const since = new Date(Date.now() - 600e3).toISOString();
    const r = (await call('GET', `/v1/questions?since=${since}`, { token: u.token })).json;
    expect(r.questions.map((q: { id: string }) => q.id)).toEqual([b.id]);
    expect(r.ids.sort()).toEqual([a.id, b.id].sort());
    await call('DELETE', `/v1/questions/${a.id}`, { token: u.token });
    expect((await call('GET', `/v1/questions?since=${since}`, { token: u.token })).json.ids).toEqual([b.id]);
    expect(jobs.at(-1)).toEqual({ name: 'purge-files', data: { prefix: `u/${u.id}/q/${a.id}/` } });
  });
});

describe('kullanıcılar birbirinin verisine erişemez', () => {
  it('soru, cevap, düzeltme, silme ve yeniden okuma', async () => {
    const a = await ready('sahip@telafi.test');
    const b = await ready('yabanci@telafi.test');
    const q = await addQuestion(a.token);
    const p = `/v1/questions/${q.id}`;
    const tries = await Promise.all([
      call('GET', p, { token: b.token }), call('PUT', p, { token: b.token, json: goodConfirm }),
      call('DELETE', p, { token: b.token }), call('POST', `${p}/retry`, { token: b.token }),
    ]);
    expect(tries.map((r) => r.status)).toEqual([404, 404, 404, 404]);
    const att = await call('POST', '/v1/attempts', { token: b.token, json: { attempts: [{ questionId: q.id, clientId: crypto.randomUUID(), answer: 'C', at: new Date().toISOString() }] } });
    expect(att.json.questions).toEqual([]);
    expect((await pool.query('select 1 from attempts where question_id = $1', [q.id])).rowCount).toBe(0);
    expect((await call('GET', '/v1/questions', { token: b.token })).json).toMatchObject({ ids: [], questions: [] });
    expect((await get(a.token, q.id)).json.status).toBe('active');
  });
  it('fotoğraf adresi imzasız, değiştirilmiş ya da süresi dolmuşsa açılmaz', async () => {
    const a = await ready('foto@telafi.test');
    const q = await addQuestion(a.token);
    const url = path(q.photoUrl);
    const ok = await call('GET', url);
    expect(ok.status).toBe(200);
    expect((await call('GET', url.replace(/s=.{4}/, 's=AAAA'))).status).toBe(404);
    expect((await call('GET', url.split('?')[0]!)).status).toBe(404);
    const other = Buffer.from(`u/${a.id}/q/baska/foto.jpg`).toString('base64url');
    expect((await call('GET', url.replace(/dosya\/[^?]+/, `dosya/${other}`))).status).toBe(404);
    expect((await call('GET', path(signedFileUrl(`u/${a.id}/q/${q.id}/foto.jpg`, Date.now() - 3600e3)))).status).toBe(404);
  });
});

it('temizlenmiş fotoğraf gölgeyi siler, yazıyı bırakır', async () => {
  const w = 400, h = 300;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g"><stop offset="0" stop-color="#8a8a86"/><stop offset="1" stop-color="#f4f2ec"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><rect x="60" y="140" width="280" height="6" fill="#222"/></svg>`;
  const out = await sharp(await cleanPhoto(await sharp(Buffer.from(svg)).jpeg().toBuffer())).greyscale().raw().toBuffer();
  const px = (x: number, y: number) => out[y * w + x]!;
  expect(px(20, 40)).toBeGreaterThan(235);
  expect(px(380, 40)).toBeGreaterThan(235);
  expect(px(80, 143)).toBeLessThan(90);
  expect(px(320, 143)).toBeLessThan(90);
});
