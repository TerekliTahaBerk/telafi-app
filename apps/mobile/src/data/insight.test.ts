import type { Insight } from '@telafi/shared';
import { beforeEach, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => ({ saved: new Map<string, unknown>(), signOut: [] as (() => void)[] }));
vi.mock('./db', () => ({
  kv: { get: (k: string) => fake.saved.get(k) ?? null, set: (k: string, v: unknown) => void fake.saved.set(k, v), remove: (k: string) => void fake.saved.delete(k) },
}));
vi.mock('./session', () => ({ onSignOut: (fn: () => void) => void fake.signOut.push(fn) }));

const insight = { sentence: 'Yolu biliyorsun.', subjects: [{ subjectId: 'tyt-matematik', sentence: 'Son satırı bir daha hesapla.' }] } as Insight;

beforeEach(() => {
  vi.resetModules();
  fake.saved.clear();
  fake.signOut.length = 0;
});

it('gelen içgörü telefonda saklanır', async () => {
  const { getInsight, putInsight } = await import('./insight');
  putInsight(insight);
  expect([getInsight(), fake.saved.get('insight')]).toEqual([insight, insight]);
});

it('çıkınca içgörü ekranda kalmaz', async () => {
  fake.saved.set('insight', insight);
  const { getInsight } = await import('./insight');
  expect(getInsight()).toEqual(insight);
  for (const fn of fake.signOut) fn();
  expect(getInsight()).toBeNull();
});
