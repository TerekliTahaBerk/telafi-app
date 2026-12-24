import type { ErrorCode, Question } from '@telafi/shared';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { opensUploads, queueStateFor, retryDelay } from '@/lib/access';
import { unfinished } from '@/lib/notebook';
import { api, failCode } from './api';
import { local, type QueueItem } from './db';
import { dropDraft } from './drafts';
import { dropQuestion, findQuestion, putQuestions, useNotebook } from './notebook';
import { getMe, onSessionChange, onSignOut, refreshMe } from './session';
import { createStore } from './store';

/** Fotoğraflar yüklenene kadar burada durur. Yol her açılışta yeniden kurulur: iOS uygulama klasörünün adını değiştirir. */
const folder = () => new Directory(Paths.document, 'sira');
export const queueFile = (item: Pick<QueueItem, 'file'>) => new File(folder(), item.file);

/** 1.0.2 ve öncesinde veli onayı beklerken takılan fotoğraf; onay kalktığı için sıraya döner. */
const freed = (i: QueueItem): QueueItem => ((i.reason as string) === 'guardian_required' ? { ...i, state: 'waiting', reason: null } : i);
/** `leaving`: silinmekte olan soruların numaraları. */
const store = createStore<{ items: QueueItem[]; leaving: string[] }>({ items: local.queue().map(freed), leaving: [] });
export const useQueue = () => store.use().items;
export const isLeaving = (clientId: string) => store.get().leaving.includes(clientId);

/** Kullanıcıdan ya da bağlantıdan bir şey bekleyenler: yüklenmemiş fotoğraflar ve deftere eklenmemiş sorular. */
export function useWaiting(): { items: QueueItem[]; open: Question[] } {
  const { items } = store.use();
  const { questions } = useNotebook();
  return { items: items.filter((i) => !isLeaving(i.clientId)), open: unfinished(questions).filter((q) => !isLeaving(q.clientId)) };
}

function save(item: QueueItem) {
  local.saveQueueItem(item);
  const rest = store.get().items.filter((i) => i.clientId !== item.clientId);
  store.set({ items: [...rest, item].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) });
}
export function removeFromQueue(clientId: string) {
  const item = store.get().items.find((i) => i.clientId === clientId);
  local.removeQueueItem(clientId);
  store.set({ items: store.get().items.filter((i) => i.clientId !== clientId) });
  if (item) {
    const f = queueFile(item);
    if (f.exists) f.delete();
  }
}

export async function addPhoto(uri: string): Promise<string> {
  const clientId = randomUUID();
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true });
  const item: QueueItem = { clientId, file: `${clientId}.jpg`, createdAt: new Date().toISOString(), state: 'waiting', reason: null, tries: 0 };
  await new File(uri).move(queueFile(item));
  save(item);
  void runQueue();
  return clientId;
}

/** Kadrajı düzeltilen ya da yeniden çekilen fotoğraf: yüklenmediyse sıradakinin yerine geçer, yüklendiyse sunucudaki soru yeniden okunur. */
export async function recrop(clientId: string, uri: string) {
  await uploads.get(clientId)?.catch(() => {});
  const item = store.get().items.find((i) => i.clientId === clientId);
  if (item) {
    // Yeni ad: resimler adresiyle saklandığı için aynı adda eski kadraj görünürdü.
    const file = `${clientId}-${Date.now()}.jpg`;
    await new File(uri).move(queueFile({ file }));
    const old = queueFile(item);
    // Fotoğraf değişti: takılı kalan da baştan denenir.
    save({ ...item, file, state: 'waiting', reason: null });
    if (old.exists) old.delete();
    void runQueue();
    return;
  }
  const q = findQuestion(clientId);
  if (!q) return;
  putQuestions([await api.replacePhoto(q.id, new File(uri))]);
  dropDraft(q.id);
}

/** Sorudan vazgeçilir. Yüklenmekteyse yükleme beklenir, yoksa sunucuda sahipsiz bir soru kalırdı. */
export async function drop(clientId: string) {
  await uploads.get(clientId)?.catch(() => {});
  removeFromQueue(clientId);
  const q = findQuestion(clientId);
  if (!q) return;
  await api.deleteQuestion(q.id);
  dropQuestion(q.id);
  dropDraft(q.id);
}

/** Soru sıradan hemen çıkar, kendisi ekran kapandıktan sonra silinir; yoksa kapanırken "bu soru artık yok" görünürdü. Silinemezse sıraya geri döner. */
export async function dropLater(clientId: string, wait = 600) {
  store.set({ leaving: [...store.get().leaving, clientId] });
  await new Promise((r) => setTimeout(r, wait));
  await drop(clientId).catch(failCode);
  store.set({ leaving: store.get().leaving.filter((id) => id !== clientId) });
}

const uploads = new Map<string, Promise<unknown>>();
let running = false;
let timer: ReturnType<typeof setTimeout> | undefined;
/** Sıradaki fotoğrafları eskiden yeniye yükler. `retryBlocked`: izin ya da hak açılmış olabilir. */
export async function runQueue(retryBlocked = false) {
  if (retryBlocked) for (const i of store.get().items) if (i.state === 'blocked') save({ ...i, state: 'waiting', reason: null });
  if (running || !getMe()) return;
  running = true;
  clearTimeout(timer);
  let stale = false;
  try {
    for (;;) {
      const item = store.get().items.find((i) => i.state === 'waiting');
      if (!item || !getMe()) break;
      const file = queueFile(item);
      if (!file.exists) { removeFromQueue(item.clientId); continue; }
      try {
        const sent = api.upload(item.clientId, file).then((q) => {
          putQuestions([q]);
          removeFromQueue(item.clientId);
        });
        uploads.set(item.clientId, sent);
        await sent.finally(() => uploads.delete(item.clientId));
        stale = true;
      } catch (e) {
        if (!getMe()) break;
        const code = failCode(e);
        const state = queueStateFor(code as ErrorCode | 'offline');
        save({ ...item, state, reason: code, tries: item.tries + 1 });
        // Sunucu izin yok dediyse telefondaki hesap bilgisi eskidir; ekranlar "izin var" demeyi sürdürmesin.
        if (state === 'blocked') stale = true;
        if (state === 'waiting') {
          timer = setTimeout(() => void runQueue(), retryDelay(item.tries));
          break;
        }
      }
    }
  } finally {
    running = false;
  }
  if (stale) void refreshMe().catch(failCode);
}

let known = getMe();
/** İzin ya da hak hangi yoldan açılırsa açılsın, bekleyen fotoğraflar kendiliğinden yüklenir. */
onSessionChange(() => {
  const before = known;
  known = getMe();
  if (before && known && opensUploads(before, known)) void runQueue(true);
});

onSignOut(() => {
  clearTimeout(timer);
  store.set({ items: [], leaving: [] });
  const dir = folder();
  if (dir.exists) dir.delete();
});
