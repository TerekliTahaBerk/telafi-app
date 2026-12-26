import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { env } from './env.ts';
import { log } from './log.ts';

pg.types.setTypeParser(1082, (v) => v); // date: metin olarak kalsın, saat dilimi kaymasın
// JIT kapalı: sorgular küçük, tahminler büyük olunca Postgres her sorguyu yüzlerce milisaniye derliyor.
export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 10, options: '-c jit=off' });
pool.on('error', (e) => log('error', 'db_pool', { message: e.message }));

export type Db = pg.Pool | pg.PoolClient;
type Row = Record<string, any>;
export const rows = async <T extends Row = Row>(db: Db, sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows;
export const one = async <T extends Row = Row>(db: Db, sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Kullanıcı başına kilit: aynı anda gelen iki istek hakkı aşamaz. */
export const lockUser = (c: pg.PoolClient, userId: string) => c.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [userId]);

export async function migrate() {
  const dir = new URL('../migrations/', import.meta.url);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  await tx(async (c) => {
    await c.query('select pg_advisory_xact_lock(727274)');
    await c.query('create table if not exists migrations (name text primary key, at timestamptz not null default now())');
    const done = new Set((await rows<{ name: string }>(c, 'select name from migrations')).map((r) => r.name));
    for (const f of files) {
      if (done.has(f)) continue;
      await c.query(await readFile(new URL(f, dir), 'utf8'));
      await c.query('insert into migrations (name) values ($1)', [f]);
      log('info', 'migration', { file: f });
    }
  });
}
