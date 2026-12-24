import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/env.ts';
import { revenuecatJob } from '../src/revenuecat.ts';
import './helpers.ts';

const URL = 'https://revenuecat.test/apple/gizli-parca';
const answer = (status: number) => vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => new Response('ic hata metni', { status }));
beforeEach(() => { env.REVENUECAT_APPLE_URL = URL; });
afterEach(() => { env.REVENUECAT_APPLE_URL = undefined; vi.unstubAllGlobals(); });

describe('RevenueCat iletimi', () => {
  it('Apple gövdesini değiştirmeden yollar', async () => {
    const f = answer(200);
    vi.stubGlobal('fetch', f);
    await revenuecatJob('imzali.govde.burada');
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe(URL);
    expect(init).toMatchObject({ method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"signedPayload":"imzali.govde.burada"}' });
  });
  it('hata yanıtında iş yeniden denensin diye düşer; adresi ve yanıtı hataya yazmaz', async () => {
    vi.stubGlobal('fetch', answer(503));
    const e = await revenuecatJob('x.y.z').then(() => null, (err: Error) => err);
    expect(e?.message).toBe('revenuecat 503');
  });
  it('bağlantı kurulamazsa da adresi hataya yazmaz', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError(`fetch failed ${URL}`); }));
    const e = await revenuecatJob('x.y.z').then(() => null, (err: Error) => err);
    expect(e?.message).toBe('revenuecat TypeError');
  });
  it('adres sonradan boşaltılırsa kuyrukta kalan iş hiçbir yere gitmez', async () => {
    const f = answer(200);
    vi.stubGlobal('fetch', f);
    env.REVENUECAT_APPLE_URL = undefined;
    await revenuecatJob('x.y.z');
    expect(f).not.toHaveBeenCalled();
  });
});
