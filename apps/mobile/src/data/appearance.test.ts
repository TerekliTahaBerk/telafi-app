import { beforeEach, describe, expect, it, vi } from 'vitest';

const phone = vi.hoisted(() => ({ saved: {} as Record<string, unknown>, asked: [] as string[] }));
vi.mock('react-native', () => ({
  Settings: { get: (k: string) => phone.saved[k], set: (v: Record<string, unknown>) => Object.assign(phone.saved, v) },
  Appearance: { setColorScheme: (s: string) => phone.asked.push(s) },
  useColorScheme: () => 'light',
}));

const open = async () => {
  vi.resetModules();
  return import('./appearance');
};

describe('görünüm seçimi', () => {
  beforeEach(() => { phone.saved = {}; phone.asked = []; });

  it('seçilmemişse otomatiktir ve telefonun ayarına dokunmaz', async () => {
    const { getLook } = await open();
    expect(getLook()).toBe('auto');
    expect(phone.asked).toEqual([]);
  });

  it('seçim hemen uygulanır ve telefonda kalır', async () => {
    const first = await open();
    first.chooseLook('dark');
    expect(phone.asked).toEqual(['dark']);
    expect(first.getLook()).toBe('dark');
    phone.asked = [];
    const again = await open();
    expect(again.getLook()).toBe('dark');
    // İlk ekran çizilmeden uygulanır.
    expect(phone.asked).toEqual(['dark']);
  });

  it('otomatiğe dönünce telefonun ayarı geri gelir', async () => {
    const { chooseLook, getLook } = await open();
    chooseLook('light');
    chooseLook('auto');
    expect(phone.asked).toEqual(['light', 'auto']);
    expect(getLook()).toBe('auto');
    expect((await open()).getLook()).toBe('auto');
  });

  it('tanımadığı bir değeri otomatik sayar', async () => {
    phone.saved = { look: 'mor' };
    expect((await open()).getLook()).toBe('auto');
  });

  it('karanlık mı sorusunda seçim telefonun ayarından önce gelir', async () => {
    const { isDark } = await open();
    expect(isDark('auto', 'dark')).toBe(true);
    expect(isDark('auto', 'light')).toBe(false);
    expect(isDark('light', 'dark')).toBe(false);
    expect(isDark('dark', 'light')).toBe(true);
  });
});
