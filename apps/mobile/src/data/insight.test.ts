import type { Insight } from '@telafi/shared';
import { beforeEach, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ saved: new Map<string, unknown>(), locale: [] as (() => void)[], signOut: [] as (() => void)[] }));
vi.mock('./db', () => ({
  kv: { get: (k: string) => fake.saved.get(k) ?? null, set: (k: string, v: unknown) => void fake.saved.set(k, v), remove: (k: string) => void fake.saved.delete(k) },
}));
vi.mock('./session', () => ({ onSignOut: (fn: () => void) => void fake.signOut.push(fn) }));
vi.mock('@/i18n', () => ({ onLocaleChange: (fn: () => void) => void fake.locale.push(fn) }));

const insight = { sentence: 'Yolu biliyorsun.', subjects: [{ subjectId: 'tyt-matematik', sentence: 'Son satırı bir daha hesapla.' }] } as Insight;

beforeEach(() => {
  vi.resetModules();
  fake.saved.clear();
  fake.locale.length = fake.signOut.length = 0;
});

it('dil değişince eski dilde yazılmış içgörü ne ekranda ne telefonda kalır', async () => {
  const { getInsight, putInsight } = await import('./insight');
  putInsight(insight);
  expect(getInsight()).toEqual(insight);
  for (const fn of fake.locale) fn();
  expect(getInsight()).toBeNull();
  expect(fake.saved.has('insight')).toBe(false);
});

it('çıkınca içgörü ekranda kalmaz', async () => {
  fake.saved.set('insight', insight);
  const { getInsight } = await import('./insight');
  expect(getInsight()).toEqual(insight);
  for (const fn of fake.signOut) fn();
  expect(getInsight()).toBeNull();
});
