import type { ProblemReport } from '@telafi/shared';
import { beforeEach, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ kv: {} as Record<string, unknown>, online: true, state: 'active', change: [] as ((s: string) => void)[], fetch: vi.fn(), handler: null as null | ((e: unknown, fatal?: boolean) => void), before: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios', Version: '26.2' }, AppState: { get currentState() { return fake.state; }, addEventListener: (_: string, fn: (s: string) => void) => { fake.change.push(fn); return { remove() {} }; } } }));
vi.mock('expo-file-system', () => ({ UploadType: { MULTIPART: 1 } }));
vi.mock('./db', () => ({ kv: { get: (k: string) => fake.kv[k] ?? null, set: (k: string, v: unknown) => { fake.kv[k] = v; } } }));
vi.mock('./network', () => ({ isOnline: () => fake.online, onReconnect() {} }));
vi.stubGlobal('fetch', fake.fetch);
vi.stubGlobal('__DEV__', true);
vi.stubGlobal('ErrorUtils', { getGlobalHandler: () => fake.before, setGlobalHandler: (fn: typeof fake.handler) => { fake.handler = fn; } });

const waiting = () => (fake.kv.problems ?? []) as ProblemReport[];
const start = async () => ({ ...(await import('./problems')), ...(await import('./api')) });
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ now: new Date('2026-12-25T10:00:00Z') });
  Object.assign(fake, { kv: {}, online: true, state: 'active', change: [], handler: null });
  fake.fetch.mockReset().mockResolvedValue(new Response('{"ok":true}'));
  fake.before.mockReset();
});

it('çökme kapanmadan önce telefona yazılır, sonra iOS işini yapar', async () => {
  const { atPlace } = await start();
  atPlace('question/[id]');
  fake.handler!(new Error('bozuldu'), true);
  expect(waiting()).toMatchObject([{ kind: 'crash', place: 'question/[id]', message: 'Error: bozuldu', n: 1 }]);
  expect(fake.before).toHaveBeenCalledTimes(1);
});

it('hata sürüm ve oturumla gider, gidince telefondan silinir', async () => {
  const { failCode, setToken } = await start();
  setToken('anahtar');
  expect(failCode(new Error('bozuldu'))).toBe('server');
  await vi.runAllTimersAsync();
  const [url, init] = fake.fetch.mock.calls[0]!;
  expect(url).toMatch(/\/v1\/errors$/);
  expect(init.headers).toMatchObject({ authorization: 'Bearer anahtar', 'x-telafi-surum': expect.stringMatching(/^\d+\.\d+\.\d+$/) });
  expect(JSON.parse(init.body)).toMatchObject({ os: 'iOS 26.2', errors: [{ kind: 'action', message: 'Error: bozuldu' }] });
  expect(waiting()).toEqual([]);
});

it('sunucunun bilinen yanıtları hata sayılmaz', async () => {
  const { failCode, ApiFail } = await start();
  expect(failCode(new ApiFail('quota_questions'))).toBe('quota_questions');
  expect(waiting()).toEqual([]);
});

it('gönderilemeyen hata bekler; sunucu reddederse ısrar edilmez', async () => {
  const { failCode, sendProblems } = await start();
  fake.fetch.mockRejectedValueOnce(new Error('ağ'));
  failCode(new Error('a'));
  await vi.runAllTimersAsync();
  expect(waiting()).toHaveLength(1);
  fake.fetch.mockResolvedValueOnce(new Response('{}', { status: 429 }));
  await sendProblems();
  expect(waiting()).toHaveLength(1);
  fake.fetch.mockResolvedValueOnce(new Response('{}', { status: 400 }));
  await sendProblems();
  expect(waiting()).toEqual([]);
});

it('telefon bağlıyken arka arkaya iki istek yanıtsız kalırsa yazılır; tek kopma, bağlantısızlık ve arka plan yazılmaz', async () => {
  const { api } = await start();
  fake.fetch.mockImplementation(async (url: string) => { if (url.endsWith('/v1/me')) throw new Error('ağ'); return new Response('{}'); });
  const miss = () => api.me().catch(() => {});
  await miss();
  expect(waiting()).toEqual([]);
  await miss();
  expect(waiting()).toMatchObject([{ kind: 'unreachable', message: 'Bağlantı kurulamadı', n: 1 }]);
  fake.kv.problems = [];
  fake.online = false;
  await miss();
  fake.online = true;
  fake.state = 'background';
  await miss();
  expect(waiting()).toEqual([]);
});

it('okunamayan sunucu yanıtı durum koduyla yazılır', async () => {
  const { api } = await start();
  fake.fetch.mockResolvedValueOnce(new Response('<html>Bad Gateway</html>', { status: 502 }));
  await expect(api.me()).rejects.toMatchObject({ code: 'server' });
  expect(waiting()).toMatchObject([{ kind: 'unreachable', message: 'Sunucu yanıtı okunamadı (502)' }]);
});
