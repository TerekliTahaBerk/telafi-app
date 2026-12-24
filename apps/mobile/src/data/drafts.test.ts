import { beforeEach, expect, it, vi } from 'vitest';
import { draftOf } from '@/lib/options';
import { question } from '@/lib/test-data';
import type { Unsaved } from './drafts';

const phone = vi.hoisted(() => ({ kv: new Map<string, string>(), signOut: [] as (() => void)[] }));
vi.mock('./db', () => ({ kv: { get: (k: string) => JSON.parse(phone.kv.get(k) ?? 'null') as unknown, set: (k: string, v: unknown) => void phone.kv.set(k, JSON.stringify(v)) } }));
vi.mock('./session', () => ({ onSignOut: (fn: () => void) => void phone.signOut.push(fn) }));

const unsaved = (wasActive: boolean): Unsaved => ({ draft: { ...draftOf(question(), 'YKS'), correctAnswer: null }, math: {}, reason: null, note: 'sor', wasActive });
/** Uygulama kapanıp yeniden açılmış gibi. */
const reopen = () => { vi.resetModules(); return import('./drafts'); };
beforeEach(() => { phone.kv.clear(); phone.signOut.length = 0; });

it('cevabı sonra girilecek soru uygulama kapanınca da durur', async () => {
  (await reopen()).setDraft('q', unsaved(false));
  expect((await reopen()).getDraft('q')).toEqual(unsaved(false));
});
it('defterdeki sorunun kaydedilmemiş düzeltmesi sonraki açılışa kalmaz', async () => {
  (await reopen()).setDraft('q', unsaved(true));
  expect((await reopen()).getDraft('q')).toBeUndefined();
});
it('henüz gönderilmemiş elle yazılan soru da kalmaz: bir daha açılacağı yer yoktur', async () => {
  (await reopen()).setDraft('q', { ...unsaved(false), fresh: true });
  expect((await reopen()).getDraft('q')).toBeUndefined();
});
it('kaydedilen ya da silinen sorunun taslağı telefondan da silinir', async () => {
  const { setDraft, dropDraft } = await reopen();
  setDraft('q', unsaved(false));
  dropDraft('q');
  expect((await reopen()).getDraft('q')).toBeUndefined();
});
