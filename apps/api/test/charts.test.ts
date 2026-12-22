import { describe, expect, it } from 'vitest';
import { chartsOf } from '../src/charts.ts';
import { addQuestion, call, pool, ready } from './helpers.ts';

/** 21 Aralık 2026 pazartesi. */
const today = '2026-12-23', monday = '2026-12-21';
const run = (questions: [string, string][], answers: [string, string, boolean][] = []) =>
  chartsOf(questions.map(([id, day]) => ({ id, day })), answers.map(([id, day, correct]) => ({ id, day, correct })), today, monday);

describe('içgörü grafikleri', () => {
  it('sekiz haftayı eskiden yeniye verir, daha eskisini saymaz', () => {
    const { weeks } = run([['eski', '2026-11-01'], ['ilk', '2026-11-02'], ['gecen', '2026-12-20'], ['bu', '2026-12-21']]);
    expect(weeks.map((w) => w.start)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21']);
    expect(weeks.map((w) => w.added)).toEqual([1, 0, 0, 0, 0, 0, 1, 1]);
  });
  it('hafta sonunda telafi edilmiş duran soruyu bir kez sayar', () => {
    const { weeks } = run([['a', '2026-12-01'], ['b', '2026-12-01'], ['c', '2026-12-01']], [
      // a: geçen hafta doldu, bu hafta yine doğru; yeni telafi değil.
      ['a', '2026-12-15', true], ['a', '2026-12-22', true],
      // b: geçen hafta dolup aynı hafta açıldı, bu hafta yeniden doldu.
      ['b', '2026-12-15', true], ['b', '2026-12-17', false], ['b', '2026-12-22', true],
      // c: bu hafta doldu ve açıldı.
      ['c', '2026-12-21', true], ['c', '2026-12-23', false],
    ]);
    expect(weeks.map((w) => w.filled).slice(-2)).toEqual([1, 1]);
  });
  it('sekiz haftadan önce dolmuş soruyu yeniden telafi saymaz', () => {
    expect(run([['a', '2026-09-01']], [['a', '2026-09-05', true], ['a', '2026-12-22', true]]).weeks.at(-1)!.filled).toBe(0);
  });
  it('çalışılan gün hem eklenen soruyu hem çözülen tekrarı sayar, 28 günden eskisini vermez', () => {
    const { days } = run([['a', '2026-11-25'], ['b', '2026-12-22']], [['b', '2026-12-22', false], ['a', '2026-11-26', true]]);
    expect(days).toEqual([{ day: '2026-11-26', n: 1 }, { day: '2026-12-22', n: 2 }]);
  });
  it('hatırlamayı son görüşten beri geçen güne göre toplar; aynı gün çözülen sayılmaz', () => {
    const { memory } = run([['a', '2026-11-01'], ['b', '2026-12-01']], [
      ['a', '2026-11-01', true], ['a', '2026-11-02', true], ['a', '2026-11-05', false], ['a', '2026-12-05', true],
      ['b', '2026-12-10', false], ['b', '2026-12-10', true],
    ]);
    expect(memory).toEqual([
      { days: 1, asked: 1, right: 1 }, { days: 3, asked: 1, right: 0 }, { days: 7, asked: 1, right: 0 }, { days: 15, asked: 0, right: 0 }, { days: 30, asked: 1, right: 1 },
    ]);
  });
  it('istek kendi sorularından çizilir; hatırlama çizgisi yalnızca Plus’ta gelir', async () => {
    const u = await ready('grafik@telafi.test'), other = await ready('grafik-2@telafi.test');
    const q = await addQuestion(u.token);
    await addQuestion(other.token);
    await addQuestion(other.token);
    await call('POST', '/v1/attempts', { token: u.token, json: { attempts: [{ questionId: q.id, clientId: crypto.randomUUID(), answer: 'C', at: new Date().toISOString() }] } });
    const free = (await call('GET', '/v1/insight', { token: u.token })).json;
    expect(free.enough).toBe(false);
    expect(free.charts.weeks.at(-1)).toMatchObject({ added: 1, filled: 1 });
    expect(free.charts.days.map((d: { n: number }) => d.n)).toEqual([2]);
    expect(free.charts.memory).toBeNull();
    await pool.query("insert into subscriptions values ($1,$2,'p','Sandbox', now() + interval '10 days', null, true, now())", [crypto.randomUUID(), u.id]);
    expect((await call('GET', '/v1/insight', { token: u.token })).json.charts.memory).toHaveLength(5);
  });
});
