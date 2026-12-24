import { pool } from './db.ts';
import { log } from './log.ts';

/** Kullanıcının bu gün ve saatte uygulamada olduğunu yazar. Sık gelen istekler dakikada bir yazılır. Yazılamazsa asıl istek etkilenmez. */
export async function touch(userId: string) {
  await pool.query(
    `insert into activity_hours (user_id, day, hour, last_at)
     select id, (now() at time zone 'Europe/Istanbul')::date, extract(hour from now() at time zone 'Europe/Istanbul'), now() from users where id = $1
     on conflict (user_id, day, hour) do update set last_at = excluded.last_at where activity_hours.last_at < now() - interval '1 minute'`,
    [userId]).catch((e: Error) => log('warn', 'activity', { message: e.message }));
}

export const forgetActivity = () => pool.query("delete from activity_hours where day < current_date - interval '1 year'");
