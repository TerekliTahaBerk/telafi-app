import { findTopic } from '@telafi/shared';
import { expect, it } from 'vitest';
import { fillReviewAccount, SAMPLES } from '../src/review-sample.ts';
import { call, pool, ready } from './helpers.ts';

it('örnek soruların konusu, şıkları ve doğru cevabı tutarlıdır', () => {
  for (const s of SAMPLES) {
    expect(findTopic(s.topicId), s.topicId).not.toBeNull();
    expect(new Set(s.options).size, s.text).toBe(5);
    expect(s.yours, s.text).not.toBe(s.correct);
    // Tekrarlar eklendikten sonra ve bugünden önce, sırayla.
    expect((s.tries ?? []).every(([after], i, all) => after > (all[i - 1]?.[0] ?? 0) && after <= s.day), s.text).toBe(true);
  }
  expect(new Set(SAMPLES.map((s) => s.text)).size).toBe(SAMPLES.length);
});

it('inceleme hesabında sekiz haftanın grafiği çizilir; yarım kalan hesap tamamlanır, dolu hesap ikilenmez', async () => {
  const u = await ready('ornek@telafi.test');
  const c = await pool.connect();
  const count = async () => Number((await pool.query('select count(*) from questions where user_id = $1', [u.id])).rows[0].count);
  try {
    await fillReviewAccount(c, u.id);
    await pool.query('delete from questions where id in (select id from questions where user_id = $1 limit 20)', [u.id]);
    await fillReviewAccount(c, u.id);
    expect(await count()).toBe(SAMPLES.length);
    await fillReviewAccount(c, u.id);
    expect(await count()).toBe(SAMPLES.length);
  } finally { c.release(); }
  await pool.query("insert into subscriptions values ($1,$2,'p','Sandbox', now() + interval '10 days', null, true, now())", [crypto.randomUUID(), u.id]);
  const { charts } = (await call('GET', '/v1/insight', { token: u.token })).json;
  expect(charts.weeks.filter((w: { added: number }) => w.added > 0).length).toBeGreaterThanOrEqual(7);
  expect(charts.memory.slice(0, 4).every((m: { asked: number }) => m.asked >= 5)).toBe(true);
});
