import { findTopic, localDay, type Question, splitMath, zConfirm } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { assertAiAllowed } from '../src/access.ts';
import { hash, newToken } from '../src/crypto.ts';
import { call, jobs, lastCode, mails, pool, ready, signIn } from './helpers.ts';

const year = new Date().getUTCFullYear();
const verify = (email: string, code: string) => call('POST', '/v1/auth/verify', { json: { email, code, timeZone: 'Europe/Istanbul' } });
const ask = (email: string) => call('POST', '/v1/auth/code', { json: { email } });
const wrong = (code: string) => (code === '000000' ? '111111' : '000000');

describe('giriş kodu', () => {
  it('kod bir kez çalışır, veritabanında açık durmaz', async () => {
    expect((await ask('Bir@Telafi.test')).status).toBe(200);
    const code = lastCode('bir@telafi.test');
    const row = (await pool.query("select * from login_codes where email = 'bir@telafi.test'")).rows[0];
    expect(JSON.stringify(row)).not.toContain(code);
    const ok = await verify('bir@telafi.test', code);
    expect(ok.status).toBe(200);
    expect(ok.json.me).toMatchObject({ email: 'bir@telafi.test', plan: 'free', aiConsent: false });
    expect((await verify('bir@telafi.test', code)).json.error).toBe('code_expired');
  });
  it('beş yanlıştan sonra doğru kod da kabul edilmez', async () => {
    await ask('iki@telafi.test');
    const code = lastCode('iki@telafi.test');
    const errors = [];
    for (let i = 0; i < 5; i++) errors.push((await verify('iki@telafi.test', wrong(code))).json.error);
    expect(errors).toEqual(['code_wrong', 'code_wrong', 'code_wrong', 'code_wrong', 'code_locked']);
    expect((await verify('iki@telafi.test', code)).json.error).toBe('code_locked');
  });
  it('süresi dolan ve yerine yenisi istenen kod çalışmaz', async () => {
    await ask('uc@telafi.test');
    const first = lastCode('uc@telafi.test');
    await ask('uc@telafi.test');
    const second = lastCode('uc@telafi.test');
    if (first !== second) expect((await verify('uc@telafi.test', first)).json.error).toBe('code_wrong');
    await pool.query("update login_codes set expires_at = now() - interval '1 second' where email = 'uc@telafi.test'");
    expect((await verify('uc@telafi.test', second)).json.error).toBe('code_expired');
  });
  it('aynı adrese saatte en fazla altı kod gider', async () => {
    const s = [];
    for (let i = 0; i < 7; i++) s.push((await ask('dort@telafi.test')).status);
    expect(s).toEqual([200, 200, 200, 200, 200, 200, 429]);
  });
  it('inceleme hesabı sabit kodla girer, mail gitmez', async () => {
    const before = mails.length;
    await ask('inceleme@telafi.test');
    expect(mails.length).toBe(before);
    expect((await verify('inceleme@telafi.test', '424242')).status).toBe(200);
    expect((await verify('inceleme@telafi.test', '424243')).json.error).toBe('code_wrong');
    expect((await verify('baskasi@telafi.test', '424242')).json.error).toBe('code_expired');
  });
  it('inceleme hesabı dolu açılır, yeniden girince çoğalmaz, silinince yeniden dolar', async () => {
    const enter = async () => (await verify('inceleme@telafi.test', '424242')).json;
    const list = async (token: string) => (await call('GET', '/v1/questions', { token })).json.questions as Question[];
    const first = await enter();
    expect(first.me).toMatchObject({ exam: 'YKS', aiConsent: false, plan: 'free', usage: { questions: 0 } });
    const questions = await list(first.token);
    expect(questions.length).toBeGreaterThanOrEqual(10);
    const today = localDay(new Date(), 'Europe/Istanbul');
    expect(questions.filter((q) => q.dueOn && q.dueOn <= today).length).toBeGreaterThanOrEqual(3);
    expect(questions.some((q) => q.filled)).toBe(true);
    for (const q of questions) {
      expect(zConfirm.safeParse(q).success).toBe(true);
      expect(findTopic(q.topicId)?.exam).toBe('YKS');
      expect(q.options.map((o) => o.letter)).toEqual(['A', 'B', 'C', 'D', 'E']);
      expect(q.yourAnswer).not.toBe(q.correctAnswer);
      expect(q).toMatchObject({ status: 'active', explanationStatus: 'ready' });
      const parts = [q.text, q.explanation!, q.hint!, ...q.options.map((o) => o.text)].flatMap(splitMath).filter((p) => p.type === 'math');
      for (const p of parts) expect(q.math).toHaveProperty([p.value]);
    }
    expect((await call('GET', '/v1/insight', { token: first.token })).json.enough).toBe(true);
    const again = await enter();
    expect((await list(again.token)).length).toBe(questions.length);
    await call('DELETE', '/v1/me', { token: again.token });
    expect((await list((await enter()).token)).length).toBe(questions.length);
  });
  it('oturumsuz istek ve çıkıştan sonraki istek reddedilir', async () => {
    expect((await call('GET', '/v1/me')).status).toBe(401);
    const { token } = await signIn('bes@telafi.test');
    expect((await call('GET', '/v1/me', { token })).status).toBe(200);
    await call('POST', '/v1/logout', { token });
    expect((await call('GET', '/v1/me', { token })).status).toBe(401);
  });
});

describe('izin ve kaldırılan veli onayı', () => {
  /** Veli onayı varken gönderilmiş bir mailin kaydı. */
  const oldMail = async (userId: string, more = '') => {
    const token = newToken();
    await pool.query(`insert into guardian_consents (user_id, guardian_email, token_hash, text_version, requested_at${more && ', approved_at, revoked_at'}) values ($1, 'veli@telafi.test', $2, '2026-12-24', now()${more})`, [userId, hash('guardian', token)]);
    return `/veli/${token}`;
  };
  it('yaş sorulmaz, yalnızca yapay zekâ izni gerekir', async () => {
    const { token, id } = await signIn('ogrenci@telafi.test');
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'ai_consent_required' });
    await call('PUT', '/v1/me/ai-consent', { token, json: { granted: true } });
    await expect(assertAiAllowed(pool, id)).resolves.toBeUndefined();
    await call('PUT', '/v1/me/ai-consent', { token, json: { granted: false } });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'ai_consent_required' });
  });
  it('eski sürümler yaş ve veli adımlarını atlar, gönderdikleri doğum yılı kaydedilmez', async () => {
    const { token, id } = await signIn('eski@telafi.test');
    const passed = { birthYear: expect.any(Number), isMinor: false, guardian: { status: 'not_needed', email: null } };
    expect((await call('GET', '/v1/me', { token })).json).toMatchObject(passed);
    expect((await call('PATCH', '/v1/me', { token, json: { birthYear: year - 15 } })).json).toMatchObject(passed);
    const sent = mails.length;
    expect((await call('POST', '/v1/me/guardian', { token, json: { email: 'veli@telafi.test' } })).json).toMatchObject(passed);
    expect(mails.length).toBe(sent);
    expect((await pool.query('select birth_year from users where id = $1', [id])).rows).toEqual([{ birth_year: null }]);
  });
  it('onayı beklenen ya da geri alınmış hesap da açılır', async () => {
    const u = await ready('bekleyen@telafi.test');
    await oldMail(u.id);
    await expect(assertAiAllowed(pool, u.id)).resolves.toBeUndefined();
    await oldMail(u.id, ', now(), now()');
    await expect(assertAiAllowed(pool, u.id)).resolves.toBeUndefined();
  });
  it('eski maildeki bağlantı onayın kalktığını söyler, veli hesabı oradan silebilir', async () => {
    const { token, id } = await signIn('silinecek@telafi.test');
    const link = await oldMail(id);
    const open = await call('GET', link);
    expect([open.status, open.text.includes('Onay artık gerekmiyor'), open.text.includes('Onaylıyorum')]).toEqual([200, true, false]);
    await call('POST', link, { form: { islem: 'sil' } });
    expect((await call('GET', '/v1/me', { token })).status).toBe(200);
    expect((await call('POST', link, { form: { islem: 'sil', eminim: '1' } })).text).toContain('Hesap silindi');
    expect((await call('GET', '/v1/me', { token })).status).toBe(401);
    expect(jobs).toContainEqual({ name: 'purge-files', data: { prefix: `u/${id}/` } });
    expect((await call('GET', link)).status).toBe(404);
  });
  it('yalnızca son maildeki bağlantı çalışır', async () => {
    const { id } = await signIn('ikimail@telafi.test');
    const old = await oldMail(id);
    const last = await oldMail(id);
    expect([(await call('GET', old)).status, (await call('GET', last)).status]).toEqual([404, 200]);
  });
  it('öğrenci 18 yaşını geçince bağlantı kapanır, veli yetişkinin hesabını silemez', async () => {
    const { token, id } = await signIn('buyudu@telafi.test');
    const link = await oldMail(id);
    await pool.query('update users set birth_year = $2 where id = $1', [id, year - 18]);
    expect((await call('GET', link)).status).toBe(200);
    await pool.query('update users set birth_year = $2 where id = $1', [id, year - 19]);
    expect((await call('POST', link, { form: { islem: 'sil', eminim: '1' } })).status).toBe(404);
    expect((await call('GET', '/v1/me', { token })).status).toBe(200);
  });
});

describe('hesap', () => {
  it('alan yalnızca kendi sınavından seçilir, sınav değişince sıfırlanır', async () => {
    const { token } = await signIn('sinav@telafi.test', { exam: 'YKS', track: 'sayisal' });
    expect((await call('GET', '/v1/me', { token })).json).toMatchObject({ exam: 'YKS', track: 'sayisal' });
    expect((await call('PATCH', '/v1/me', { token, json: { track: 'lisans' } })).status).toBe(400);
    expect((await call('PATCH', '/v1/me', { token, json: { exam: 'LGS' } })).json).toMatchObject({ exam: 'LGS', track: null });
  });
  it('silinen hesaptan geriye satır kalmaz, başka hesap etkilenmez', async () => {
    const a = await signIn('a@telafi.test');
    const b = await signIn('b@telafi.test');
    await call('PUT', '/v1/me/ai-consent', { token: a.token, json: { granted: true } });
    expect((await call('DELETE', '/v1/me', { token: a.token })).status).toBe(200);
    const left = await pool.query('select (select count(*) from users where id = $1) + (select count(*) from sessions where user_id = $1) + (select count(*) from ai_consents where user_id = $1) as n', [a.id]);
    expect(Number(left.rows[0].n)).toBe(0);
    expect((await call('GET', '/v1/me', { token: b.token })).status).toBe(200);
  });
  it('sağlık ucu bağımlılıkları bildirir', async () => {
    const r = await call('GET', '/health');
    expect(r.json).toMatchObject({ ok: true, db: 'ok', storage: 'ok', mail: 'missing', ai: 'missing', apple: 'missing' });
  });
});
