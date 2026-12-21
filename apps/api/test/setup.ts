import pg from 'pg';

// Her test işçisi kendi veritabanını kullanır; dosyalar birbirini beklemeden paralel koşar.
const base = process.env.TEST_DATABASE_URL ?? 'postgres://postgres@127.0.0.1:5544/telafi_test';
const url = new URL(base);
const name = `${url.pathname.slice(1)}_${process.env.VITEST_POOL_ID ?? '1'}`;
const admin = new pg.Client({ connectionString: base });
await admin.connect();
if (!(await admin.query('select 1 from pg_database where datname = $1', [name])).rowCount) await admin.query(`create database "${name}"`);
await admin.end();
url.pathname = `/${name}`;
process.env.DATABASE_URL = url.toString();
const db = new pg.Client({ connectionString: url.toString() });
await db.connect();
await db.query('drop schema public cascade; create schema public');
await db.end();
const { migrate } = await import('../src/db.ts');
await migrate();
