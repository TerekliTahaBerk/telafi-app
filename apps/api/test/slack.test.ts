import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/env.ts';
import { report } from '../src/problems.ts';
import { slackSent } from '../src/slack.ts';
import { app, pool, signIn } from './helpers.ts';

const HOOK = 'https://hooks.slack.test/services/gizli-parca';
const HOUR = 3_600_000;
const slack = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('ok'));
const texts = () => slack.mock.calls.map(([, init]) => JSON.parse(String(init!.body)).text as string);
const job = { source: 'server', kind: 'job', place: 'pdf', message: 'depo kapalı' } as const;
const tell = async (p: Parameters<typeof report>[0]) => { await report(p); await slackSent(); };
/** Zamanı ileri almak yerine kayıtları geriye çeker. */
const passed = async (ms: number) => {
  await pool.query("update errors set first_at = first_at - $1 * interval '1 ms', last_at = last_at - $1 * interval '1 ms'", [ms]);
  await pool.query("update rate_events set at = at - $1 * interval '1 ms' where key like 'slack%'", [ms]);
};

beforeEach(async () => {
  env.SLACK_ERROR_WEBHOOK_URL = HOOK;
  slack.mockReset().mockImplementation(async () => new Response('ok'));
  vi.stubGlobal('fetch', slack);
  await pool.query('truncate errors cascade');
  await pool.query("delete from rate_events where key like 'slack%' or key like 'hata:%'");
});
afterEach(() => { env.SLACK_ERROR_WEBHOOK_URL = undefined; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('ne zaman bildirilir', () => {
  it('ilk kez görülen hata bildirilir, tekrarı bildirilmez', async () => {
    await tell(job);
    expect(slack).toHaveBeenCalledTimes(1);
    expect(slack.mock.calls[0]![0]).toBe(HOOK);
    await tell(job);
    await passed(23 * HOUR);
    await tell(job);
    expect(slack).toHaveBeenCalledTimes(1);
    await tell({ ...job, message: 'başka hata' });
    expect(slack).toHaveBeenCalledTimes(2);
  });
  it('24 saattir görülmeyen hata geri gelirse yeniden bildirilir', async () => {
    await tell(job);
    await passed(25 * HOUR);
    await tell(job);
    expect(texts().map((t) => t.split('\n')[0])).toEqual(['*Yeni hata* · server · job', '*Hata geri geldi* · server · job']);
  });
  it('çevrimdışıyken olup sonradan gelen eski kayıt, geri gelmiş sayılmaz', async () => {
    await tell(job);
    await tell({ ...job, at: new Date(Date.now() - 72 * HOUR) });
    expect(slack).toHaveBeenCalledTimes(1);
  });
  it('kapanma 10 dakikada en çok bir kez yeniden bildirilir', async () => {
    const crash = { source: 'server', kind: 'crash', place: 'worker', message: 'bellek' } as const;
    await tell(crash);
    await passed(9 * 60_000);
    await tell(crash);
    expect(slack).toHaveBeenCalledTimes(1);
    await passed(2 * 60_000);
    await tell(crash);
    expect(slack).toHaveBeenCalledTimes(2);
    expect(texts()[1]).toMatch(/^\*Hata sürüyor\* · server · crash\n/);
  });
  it('aynı anda gelen iki ilk kayıt bir kez bildirilir', async () => {
    await Promise.all([report(job), report(job), report(job)]);
    await slackSent();
    expect(slack).toHaveBeenCalledTimes(1);
  });
  it('saatte en çok 20 mesaj gider, sonraki saatte yeniden açılır', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (let n = 0; n < 23; n++) await tell({ ...job, place: `is-${n}` });
    expect(slack).toHaveBeenCalledTimes(20);
    expect(warn.mock.calls.filter(([line]) => line.includes('slack_limit'))).toHaveLength(3);
    expect((await pool.query('select 1 from errors')).rowCount).toBe(23);
    await passed(61 * 60_000);
    await tell({ ...job, place: 'sonraki-saat' });
    expect(slack).toHaveBeenCalledTimes(21);
  });
  it('adres boşsa hiçbir yere gitmez, kayıt yine yazılır', async () => {
    env.SLACK_ERROR_WEBHOOK_URL = undefined;
    await tell(job);
    expect(slack).not.toHaveBeenCalled();
    expect((await pool.query('select 1 from errors')).rowCount).toBe(1);
  });
  it('kayıt yazılamazsa bildirim de gitmez', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await tell({ ...job, userId: 'uuid değil' });
    expect(slack).not.toHaveBeenCalled();
  });
});

describe('mesaj', () => {
  it('sürüm, iOS, İstanbul saati ve yığının ilk 5 satırı yazar; kişi yazmaz', async () => {
    const u = await signIn('slack-kisi@telafi.test');
    const at = new Date(Date.now() - HOUR);
    const stack = ['TypeError: x', ...Array.from({ length: 9 }, (_, n) => `    at f${n} (main.jsbundle:1:${n})`)].join('\n');
    await tell({ source: 'app', kind: 'action', place: 'question/[id]', message: 'kisi@ornek.test için x okunamadı', stack, userId: u.id, version: '1.0.3', os: 'iOS 26.2', at });
    const time = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'medium' }).format(at);
    expect(texts()[0]).toBe([
      '*Yeni hata* · app · action', 'Yer: question/[id]', 'Sürüm: 1.0.3 · iOS 26.2', `Saat: ${time}`,
      '```… için x okunamadı', 'at f0 (main.jsbundle:1:0)', 'at f1 (main.jsbundle:1:1)', 'at f2 (main.jsbundle:1:2)', 'at f3 (main.jsbundle:1:3)', 'at f4 (main.jsbundle:1:4)```',
    ].join('\n'));
    const sent = String(slack.mock.calls[0]![1]!.body);
    for (const secret of [u.id, 'slack-kisi', 'ornek.test']) expect(sent).not.toContain(secret);
  });
  it('bilinmeyen sürüm ve yer satırı yazılmaz', async () => {
    await tell({ source: 'server', kind: 'job', message: 'x' });
    expect(texts()[0]).not.toMatch(/Yer:|Sürüm:/);
  });
  it('uygulamadan gelen metin kanala seslenemez, bağlantı ve biçim ekleyemez', async () => {
    const res = await app.request('/v1/errors', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.7.7.7' },
      body: JSON.stringify({ os: 'iOS 26.2', errors: [{ kind: 'error', place: 'welcome', message: '<!channel> ``` <https://kotu.test|tıkla> & *kalın*' }] }),
    });
    expect(res.status).toBe(200);
    await slackSent();
    const [text] = texts();
    expect(text).toContain("&lt;!channel&gt; ''' &lt;https://kotu.test|tıkla&gt; &amp; *kalın*");
    expect(text).not.toMatch(/[<>]/);
    expect(text!.match(/```/g)).toHaveLength(2);
    expect(JSON.parse(String(slack.mock.calls[0]![1]!.body))).toMatchObject({ unfurl_links: false, unfurl_media: false });
  });
});

describe('Slack yanıt vermezse', () => {
  it.each([
    ['bağlantı kurulamazsa', async () => { throw new TypeError(`fetch failed ${HOOK}`); }, 'TypeError'],
    ['hata yanıtı gelirse', async () => new Response('no_service', { status: 404 }), '404'],
  ])('%s yalnızca günlüğe yazılır, adres yazılmaz', async (_, reply, reason) => {
    slack.mockImplementation(reply);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await tell(job);
    const lines = warn.mock.calls.map(([line]) => String(line));
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0]!)).toMatchObject({ event: 'slack_failed', reason });
    expect(lines[0]).not.toContain('gizli-parca');
    // Bildirimin kendi hatası yeni bir hata kaydı ve yeni bir bildirim doğurmaz.
    expect((await pool.query('select 1 from errors')).rowCount).toBe(1);
  });
  it('asıl iş beklemez; istek 3 saniyede bırakılır', async () => {
    const limits = vi.spyOn(AbortSignal, 'timeout');
    let answer = (_: Response) => {};
    slack.mockImplementation(() => new Promise((r) => { answer = r; }));
    await report(job); // Slack henüz yanıt vermedi, kayıt yine de döndü.
    await vi.waitFor(() => expect(slack).toHaveBeenCalledTimes(1));
    expect(limits).toHaveBeenCalledWith(3000);
    answer(new Response('ok'));
    await slackSent();
  });
});
