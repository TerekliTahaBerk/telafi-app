import type { AttemptInput, Letter, Question } from '@telafi/shared';
import { randomUUID } from 'expo-crypto';
import { applyAttempts } from '@/lib/attempts';
import { api, ApiFail, failCode, type FailCode } from './api';
import { kv, local } from './db';
import { getMe, onSignOut } from './session';
import { createStore } from './store';

type State = {
  /** Sunucudan gelen hali; bekleyen cevaplar `questions` içinde uygulanmış olur. */
  server: Question[];
  pending: AttemptInput[];
  questions: Question[];
  /** İlk eşitleme bitene kadar boş defter "defterin boş" demesin. */
  loaded: boolean;
  syncing: boolean;
  error: FailCode | null;
};
const newestFirst = (a: Question, b: Question) => b.createdAt.localeCompare(a.createdAt);

const server = local.questions().sort(newestFirst);
const pending = local.attempts();
const store = createStore<State>({ server, pending, questions: applyAttempts(server, pending), loaded: kv.get('since') !== null, syncing: false, error: null });
export const useNotebook = store.use;
export const getNotebook = store.get;
export const onNotebookChange = store.subscribe;
export const findQuestion = (clientId: string) => store.get().server.find((q) => q.clientId === clientId);

const show = (s: Partial<Pick<State, 'server' | 'pending'>>) => {
  const next = { ...store.get(), ...s };
  store.set({ ...s, questions: applyAttempts(next.server, next.pending) });
};

/** Sunucudan gelen soruları telefona yazar ve ekrana yansıtır. */
export function putQuestions(list: Question[], keep?: string[]) {
  if (!getMe()) return;
  local.saveQuestions(list, keep);
  const fresh = new Map(list.map((q) => [q.id, q]));
  const kept = keep && new Set(keep);
  const old = store.get().server.filter((q) => !fresh.has(q.id) && (!kept || kept.has(q.id)));
  show({ server: [...old, ...list].sort(newestFirst) });
}
export function dropQuestion(id: string) {
  local.removeQuestion(id);
  show({ server: store.get().server.filter((q) => q.id !== id) });
}

async function sendAttempts() {
  const batch = store.get().pending.slice(0, 200);
  if (!batch.length) return;
  const done = () => {
    const ids = batch.map((a) => a.clientId);
    local.removeAttempts(ids);
    show({ pending: store.get().pending.filter((a) => !ids.includes(a.clientId)) });
  };
  try {
    const r = await api.attempts(batch);
    putQuestions(r.questions);
    done();
  } catch (e) {
    // Sunucunun hiç kabul etmeyeceği bir kayıt sıradaki cevapların önünü tıkamasın.
    if (e instanceof ApiFail && e.code === 'bad_request') done();
    throw e;
  }
  if (store.get().pending.length) await sendAttempts();
}

/** Cevap önce telefona yazılır; bağlantı varsa hemen, yoksa bağlanınca gider. "Bilemedim" null'dır. */
export function answer(questionId: string, letter: Letter | null) {
  const a: AttemptInput = { questionId, clientId: randomUUID(), answer: letter, at: new Date().toISOString() };
  local.addAttempt(a);
  show({ pending: [...store.get().pending, a] });
  void sync();
}

let running: Promise<void> | null = null;
let again = false;
/** Aynı anda tek eşitleme çalışır; sürerken gelen istek bitince bir kez daha çalıştırır. */
export function sync(): Promise<void> {
  if (!getMe()) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    store.set({ syncing: true });
    try {
      do {
        again = false;
        await sendAttempts();
        const r = await api.questions(kv.get('since'));
        if (!getMe()) return;
        putQuestions(r.questions, r.ids);
        kv.set('since', r.at);
        store.set({ loaded: true, error: null });
      } while (again);
    } catch (e) {
      store.set({ error: failCode(e) });
    } finally {
      running = null;
      store.set({ syncing: false });
    }
  })();
  return running;
}

onSignOut(() => store.set({ server: [], pending: [], questions: [], loaded: false, syncing: false, error: null }));
