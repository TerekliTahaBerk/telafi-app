import { compareCatalogs, findTopic, localDay, type Question, splitMath, zConfirm } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { assertAiAllowed } from '../src/access.ts';
import { CATALOGS } from '../src/texts.ts';
import { call, jobs, lastCode, lastLink, mails, pool, signIn } from './helpers.ts';

const year = new Date().getUTCFullYear();
const verify = (email: string, code: string) => call('POST', '/v1/auth/verify', { json: { email, code, locale: 'tr', timeZone: 'Europe/Istanbul' } });
const ask = (email: string, locale = 'tr') => call('POST', '/v1/auth/code', { json: { email, locale } });
const wrong = (code: string) => (code === '000000' ? '111111' : '000000');

describe('giriş kodu', () => {
  it('kod bir kez çalışır, veritabanında açık durmaz', async () => {
    expect((await ask('Bir@Telafi.test')).status).toBe(200);
    const code = lastCode('bir@telafi.test');
    const row = (await pool.query("select * from login_codes where email = 'bir@telafi.test'")).rows[0];
    expect(JSON.stringify(row)).not.toContain(code);
    const ok = await verify('bir@telafi.test', code);
    expect(ok.status).toBe(200);
    expect(ok.json.me).toMatchObject({ email: 'bir@telafi.test', plan: 'free', isMinor: true, aiConsent: false });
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
    expect(first.me).toMatchObject({ exam: 'YKS', isMinor: false, aiConsent: false, plan: 'free', usage: { questions: 0 } });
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

describe('yaş, veli ve izin', () => {
  it('18 altında veli onayı olmadan, sonra izin olmadan kapı kapalıdır', async () => {
    const { token, id } = await signIn('ogrenci@telafi.test', { birthYear: year - 15 });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'guardian_required' });
    await call('PUT', '/v1/me/ai-consent', { token, json: { granted: true } });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'guardian_required' });

    expect((await call('POST', '/v1/me/guardian', { token, json: { email: 'ogrenci@telafi.test' } })).json.error).toBe('guardian_same_email');
    const asked = await call('POST', '/v1/me/guardian', { token, json: { email: 'veli@telafi.test' } });
    expect(asked.json.guardian).toEqual({ status: 'pending', email: 'veli@telafi.test' });
    const link = lastLink('veli@telafi.test');

    // Bağlantıyı açmak ya da kutuyu işaretlemeden göndermek onay sayılmaz.
    expect((await call('GET', link)).text).toContain('Onaylıyorum');
    await call('POST', link, { form: { islem: 'onay' } });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'guardian_required' });

    expect((await call('POST', link, { form: { islem: 'onay', beyan: '1' } })).text).toContain('Onay verildi');
    await expect(assertAiAllowed(pool, id)).resolves.toBeUndefined();
    await call('PUT', '/v1/me/ai-consent', { token, json: { granted: false } });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'ai_consent_required' });
    await call('PUT', '/v1/me/ai-consent', { token, json: { granted: true } });

    await call('POST', link, { form: { islem: 'geri' } });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'guardian_required' });
    expect((await call('GET', '/v1/me', { token })).json.guardian.status).toBe('revoked');
  });
  it('veli hesabı ve verileri silebilir', async () => {
    const { token, id } = await signIn('silinecek@telafi.test', { birthYear: year - 14 });
    await call('POST', '/v1/me/guardian', { token, json: { email: 'veli2@telafi.test' } });
    const link = lastLink('veli2@telafi.test');
    await call('POST', link, { form: { islem: 'sil' } });
    expect((await call('GET', '/v1/me', { token })).status).toBe(200);
    expect((await call('POST', link, { form: { islem: 'sil', eminim: '1' } })).text).toContain('Hesap silindi');
    expect((await call('GET', '/v1/me', { token })).status).toBe(401);
    expect(jobs).toContainEqual({ name: 'purge-files', data: { prefix: `u/${id}/` } });
    expect((await call('GET', link)).status).toBe(404);
  });
  it('yeni onay maili eski bağlantıyı geçersiz kılar', async () => {
    const { token } = await signIn('ikimail@telafi.test', { birthYear: year - 16 });
    await call('POST', '/v1/me/guardian', { token, json: { email: 'yanlis@telafi.test' } });
    const old = lastLink('yanlis@telafi.test');
    await call('POST', '/v1/me/guardian', { token, json: { email: 'dogru@telafi.test' } });
    expect((await call('POST', old, { form: { islem: 'onay', beyan: '1' } })).status).toBe(404);
    expect((await call('GET', lastLink('dogru@telafi.test'))).status).toBe(200);
  });
  it('öğrenci 18 yaşını geçince veli bağlantısı kapanır', async () => {
    const u = await signIn('buyuyen@telafi.test', { birthYear: new Date().getUTCFullYear() - 17 });
    await call('POST', '/v1/me/guardian', { token: u.token, json: { email: 'veli-buyuyen@telafi.test' } });
    const link = lastLink('veli-buyuyen@telafi.test');
    expect((await call('GET', link)).status).toBe(200);
    await pool.query('update users set birth_year = 1990 where id = $1', [u.id]);
    expect((await call('GET', link)).status).toBe(404);
    expect((await call('POST', link, { form: { islem: 'sil', eminim: '1' } })).status).toBe(404);
    expect((await call('GET', '/v1/me', { token: u.token })).status).toBe(200);
  });
  it('18 altı doğum yılını değiştirip onayı atlayamaz', async () => {
    const { token } = await signIn('kacak@telafi.test', { birthYear: year - 15 });
    expect((await call('PATCH', '/v1/me', { token, json: { birthYear: year - 25 } })).json.error).toBe('not_editable');
    expect((await call('PATCH', '/v1/me', { token, json: { birthYear: year - 14 } })).status).toBe(200);
  });
  it('yetişkinde veli gerekmez, yaş girilmemişse gerekir', async () => {
    const { token, id } = await signIn('yetiskin@telafi.test');
    await call('PUT', '/v1/me/ai-consent', { token, json: { granted: true } });
    await expect(assertAiAllowed(pool, id)).rejects.toMatchObject({ code: 'guardian_required' });
    await call('PATCH', '/v1/me', { token, json: { birthYear: year - 25 } });
    await expect(assertAiAllowed(pool, id)).resolves.toBeUndefined();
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
    const a = await signIn('a@telafi.test', { birthYear: 1990 });
    const b = await signIn('b@telafi.test', { birthYear: 1990 });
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

it('sunucu metinleri beş dilde eksiksiz', () => {
  for (const [l, cat] of Object.entries(CATALOGS)) if (l !== 'tr') expect([l, compareCatalogs(CATALOGS.tr, cat)]).toEqual([l, []]);
});
