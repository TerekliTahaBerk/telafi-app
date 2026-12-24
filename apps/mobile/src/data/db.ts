import type { AttemptInput, Insight, Me, ProblemReport, Question } from '@telafi/shared';
import { openDatabaseSync } from 'expo-sqlite';
import type { QueueState } from '@/lib/access';
import type { Booklet } from '@/lib/booklet';
import type { ReminderTime } from '@/lib/reminder-plan';
import type { Unsaved } from './drafts';

const db = openDatabaseSync('telafi.db');
db.execSync(`
  pragma journal_mode = wal;
  create table if not exists questions (id text primary key, json text not null);
  create table if not exists attempts (client_id text primary key, question_id text not null, answer text not null, at text not null);
  create table if not exists queue (client_id text primary key, file text not null, created_at text not null, state text not null, reason text, tries integer not null default 0);
  create table if not exists kv (key text primary key, value text not null);
`);

type Values = {
  me: Me;
  since: string;
  insight: Insight;
  reminder: ReminderTime | 'off';
  /** Kamera soruyu bulup sabit kalınca kendisi çeksin. */
  autoShoot: boolean;
  /** Okunmuş ama deftere eklenmemiş soruların yarım kalan hali. */
  drafts: Record<string, Unsaved>;
  /** Son istenen kitapçık; PDF sekmesinden yeniden açılır. */
  booklet: Booklet;
  /** Sunucuya gönderilmeyi bekleyen hata kayıtları. */
  problems: ProblemReport[];
};
/** Otomatik çekim telefonun tercihi; çıkışta yalnızca o kalır. */
const KEPT: (keyof Values)[] = ['autoShoot'];

export const kv = {
  get<K extends keyof Values>(key: K): Values[K] | null {
    const r = db.getFirstSync<{ value: string }>('select value from kv where key = ?', key);
    return r ? (JSON.parse(r.value) as Values[K]) : null;
  },
  set<K extends keyof Values>(key: K, value: Values[K]) {
    db.runSync('insert into kv (key, value) values (?, ?) on conflict (key) do update set value = excluded.value', key, JSON.stringify(value));
  },
  remove(key: keyof Values) {
    db.runSync('delete from kv where key = ?', key);
  },
};

export type QueueItem = { clientId: string; file: string; createdAt: string; state: QueueState; reason: string | null; tries: number };

export const local = {
  questions: () => db.getAllSync<{ json: string }>('select json from questions').map((r) => JSON.parse(r.json) as Question),
  /** `keep` verilirse listede olmayan sorular başka bir cihazda silinmiştir. */
  saveQuestions(list: Question[], keep?: string[]) {
    db.withTransactionSync(() => {
      for (const q of list) db.runSync('insert into questions (id, json) values (?, ?) on conflict (id) do update set json = excluded.json', q.id, JSON.stringify(q));
      if (keep) db.runSync('delete from questions where id not in (select value from json_each(?))', JSON.stringify(keep));
    });
  },
  removeQuestion: (id: string) => void db.runSync('delete from questions where id = ?', id),

  /** "Bilemedim" boş yazıyla durur: tablo eski sürümlerde boş değer almaz. */
  attempts: () => db.getAllSync<AttemptInput>(`select client_id as clientId, question_id as questionId, nullif(answer, '') as answer, at from attempts order by at`),
  addAttempt: (a: AttemptInput) => void db.runSync('insert into attempts (client_id, question_id, answer, at) values (?, ?, ?, ?)', a.clientId, a.questionId, a.answer ?? '', a.at),
  removeAttempts: (ids: string[]) => void db.runSync('delete from attempts where client_id in (select value from json_each(?))', JSON.stringify(ids)),

  queue: () => db.getAllSync<QueueItem>('select client_id as clientId, file, created_at as createdAt, state, reason, tries from queue order by created_at'),
  saveQueueItem: (i: QueueItem) => void db.runSync(
    `insert into queue (client_id, file, created_at, state, reason, tries) values (?, ?, ?, ?, ?, ?)
     on conflict (client_id) do update set state = excluded.state, reason = excluded.reason, tries = excluded.tries`,
    i.clientId, i.file, i.createdAt, i.state, i.reason, i.tries),
  removeQueueItem: (clientId: string) => void db.runSync('delete from queue where client_id = ?', clientId),

  clear() {
    db.withTransactionSync(() => {
      db.execSync('delete from questions; delete from attempts; delete from queue;');
      db.runSync('delete from kv where key not in (select value from json_each(?))', JSON.stringify(KEPT));
    });
  },
};
