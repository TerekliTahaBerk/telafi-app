import { one, tx } from './db.ts';
import { ApiFail } from './errors.ts';

/** Kayan pencere. Anahtar kişisel veri içeriyorsa çağıran özetini verir. */
export async function limit(key: string, max: number, seconds: number) {
  const ok = await tx(async (c) => {
    await c.query('select pg_advisory_xact_lock(hashtextextended($1, 1))', [key]);
    const r = await one<{ n: number }>(c, "select count(*)::int as n from rate_events where key = $1 and at > now() - make_interval(secs => $2)", [key, seconds]);
    if (r!.n >= max) return false;
    await c.query('insert into rate_events (key) values ($1)', [key]);
    return true;
  });
  if (!ok) throw new ApiFail('rate_limited');
}
