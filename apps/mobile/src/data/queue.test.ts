import type { ErrorCode, Me } from '@telafi/shared';
import { beforeEach, expect, it, vi } from 'vitest';
import { me } from '@/lib/test-data';
import type { QueueItem } from './db';

const fake = vi.hoisted(() => ({
  me: null as unknown, listeners: [] as (() => void)[], refusal: null as string | null,
  refreshMe: vi.fn(async () => {}), upload: vi.fn(), replacePhoto: vi.fn(), deleteQuestion: vi.fn(async () => {}), dropDraft: vi.fn(), rows: [] as unknown[], questions: [] as unknown[], moved: [] as string[],
}));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'yeni' }));
vi.mock('expo-file-system', () => ({
  Paths: { document: '' },
  Directory: class { exists = true; create() {} delete() {} },
  File: class { exists = true; uri: string; constructor(...parts: unknown[]) { this.uri = String(parts.at(-1)); } async move() { fake.moved.push(this.uri); } delete() {} },
}));
vi.mock('./db', () => ({ local: { queue: () => fake.rows, saveQueueItem() {}, removeQueueItem() {} } }));
vi.mock('./drafts', () => ({ dropDraft: fake.dropDraft }));
vi.mock('./notebook', () => ({ putQuestions: (q: unknown[]) => fake.questions.push(...q), dropQuestion: (id: string) => { fake.questions = fake.questions.filter((q) => (q as { id: string }).id !== id); }, findQuestion: (id: string) => fake.questions.find((q) => (q as { clientId: string }).clientId === id) }));
vi.mock('./session', () => ({
  getMe: () => fake.me, onSignOut() {}, refreshMe: fake.refreshMe, onSessionChange: (fn: () => void) => void fake.listeners.push(fn),
}));
vi.mock('./api', () => ({ api: { upload: fake.upload, replacePhoto: fake.replacePhoto, deleteQuestion: fake.deleteQuestion }, failCode: (e: Error) => e.message }));

const student = (guardian: Me['guardian']['status'], more: Partial<Me> = {}) =>
  me({ isMinor: true, guardian: { status: guardian, email: 'veli@ornek.com' }, ...more });
const photo = (state: QueueItem['state'], reason: ErrorCode | null): QueueItem => ({ clientId: 'foto', file: 'foto.jpg', createdAt: '2026-12-22', state, reason, tries: 0 });
const become = (next: Me) => { fake.me = next; for (const fn of fake.listeners) fn(); };
const start = async (now: Me, item: QueueItem) => {
  fake.me = now;
  fake.rows = [item];
  return import('./queue');
};

beforeEach(() => {
  vi.resetModules();
  fake.listeners.length = 0;
  fake.refreshMe.mockClear();
  fake.upload.mockReset().mockResolvedValue({ id: 'soru', clientId: 'foto' });
  fake.replacePhoto.mockReset().mockResolvedValue({ id: 'soru', clientId: 'foto', status: 'queued' });
  fake.questions.length = 0;
  fake.moved.length = 0;
  fake.deleteQuestion.mockClear();
  fake.dropDraft.mockClear();
});

it('sunucu izin yok derse hesap bilgisi yenilenir: ekranlar eski onayı göstermesin', async () => {
  const { runQueue } = await start(student('approved'), photo('waiting', null));
  fake.upload.mockRejectedValue(new Error('guardian_required'));
  await runQueue();
  expect(fake.refreshMe).toHaveBeenCalledTimes(1);
});

it.each([
  ['veli onayı', student('pending'), student('approved'), 'guardian_required'],
  ['yapay zekâ izni', student('approved', { aiConsent: false }), student('approved'), 'ai_consent_required'],
  ['Plus hakkı', student('approved'), student('approved', { usage: { ...me().usage, questionLimit: 500 } }), 'quota_questions'],
] as const)('%s gelince bekleyen fotoğraf kendiliğinden yüklenir', async (_, before, after, reason) => {
  await start(before, photo('blocked', reason));
  become(after);
  await vi.waitFor(() => expect(fake.upload).toHaveBeenCalledTimes(1));
});

it('izin değişmeden gelen hesap bilgisi yüklemeyi yeniden denemez', async () => {
  await start(student('revoked'), photo('blocked', 'guardian_required'));
  become(student('revoked'));
  await new Promise((r) => setTimeout(r, 20));
  expect(fake.upload).not.toHaveBeenCalled();
});

it('yüklenmemiş fotoğrafın kadrajı telefonda değişir, yalnızca yenisi yüklenir', async () => {
  const { recrop } = await start(student('approved'), photo('waiting', null));
  await recrop('foto', 'yeni.jpg');
  await vi.waitFor(() => expect(fake.upload).toHaveBeenCalledTimes(1));
  expect([fake.moved, fake.replacePhoto.mock.calls.length]).toEqual([['yeni.jpg'], 0]);
});
it('yükleme sürerken düzeltilen kadraj, yükleme bitince sunucudaki soruya yazılır', async () => {
  let finish = (_: unknown) => {};
  fake.upload.mockReturnValue(new Promise((ok) => { finish = ok; }));
  const { recrop, runQueue } = await start(student('approved'), photo('waiting', null));
  void runQueue();
  await vi.waitFor(() => expect(fake.upload).toHaveBeenCalledTimes(1));
  const done = recrop('foto', 'yeni.jpg');
  finish({ id: 'soru', clientId: 'foto' });
  await done;
  expect(fake.replacePhoto.mock.calls.map((c) => c[0])).toEqual(['soru']);
  expect(fake.moved).toEqual([]);
});
it('yükleme sürerken vazgeçilen soru, yükleme bitince sunucudan da silinir', async () => {
  let finish = (_: unknown) => {};
  fake.upload.mockReturnValue(new Promise((ok) => { finish = ok; }));
  const { drop, runQueue } = await start(student('approved'), photo('waiting', null));
  void runQueue();
  await vi.waitFor(() => expect(fake.upload).toHaveBeenCalledTimes(1));
  const done = drop('foto');
  finish({ id: 'soru', clientId: 'foto' });
  await done;
  expect(fake.deleteQuestion.mock.calls).toEqual([['soru']]);
  expect(fake.questions).toEqual([]);
});
it('yüklenmemiş sorudan vazgeçince hiç yüklenmez', async () => {
  const { drop, runQueue } = await start(student('approved'), photo('waiting', null));
  await drop('foto');
  await runQueue();
  expect([fake.upload.mock.calls.length, fake.deleteQuestion.mock.calls.length]).toEqual([0, 0]);
});

const read = { id: 'soru', clientId: 'foto', status: 'review' };
it('yeniden çekilen fotoğraf aynı sorunun yerine geçer: soru silinmez, eski metinden kalan düzeltme unutulur', async () => {
  const { recrop, removeFromQueue } = await start(student('approved'), photo('waiting', null));
  removeFromQueue('foto');
  fake.questions.push(read);
  await recrop('foto', 'yeni.jpg');
  expect(fake.replacePhoto.mock.calls.map((c) => c[0])).toEqual(['soru']);
  expect([fake.deleteQuestion.mock.calls.length, fake.dropDraft.mock.calls]).toEqual([0, [['soru']]]);
});
it('yeni fotoğraf gönderilemezse soru ve düzeltmesi olduğu gibi kalır', async () => {
  const { recrop, removeFromQueue } = await start(student('approved'), photo('waiting', null));
  removeFromQueue('foto');
  fake.questions.push(read);
  fake.replacePhoto.mockRejectedValue(new Error('offline'));
  await expect(recrop('foto', 'yeni.jpg')).rejects.toThrow('offline');
  expect([fake.questions, fake.dropDraft.mock.calls]).toEqual([[read], []]);
});
it('silinen sorunun düzeltmesi de silinir', async () => {
  const { drop, removeFromQueue } = await start(student('approved'), photo('waiting', null));
  removeFromQueue('foto');
  fake.questions.push(read);
  await drop('foto');
  expect(fake.dropDraft.mock.calls).toEqual([['soru']]);
});

it('silinen soru sunucuyu beklemeden sıradan çıkar, silinemezse geri gelir', async () => {
  const { dropLater, isLeaving, removeFromQueue } = await start(student('approved'), photo('waiting', null));
  removeFromQueue('foto');
  fake.questions.push(read);
  fake.deleteQuestion.mockRejectedValueOnce(new Error('offline'));
  const failed = dropLater('foto', 0);
  expect(isLeaving('foto')).toBe(true);
  await failed;
  expect([isLeaving('foto'), fake.questions]).toEqual([false, [read]]);
  await dropLater('foto', 0);
  expect([isLeaving('foto'), fake.questions]).toEqual([false, []]);
});
