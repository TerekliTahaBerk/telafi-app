import { createHash } from 'node:crypto';
import { cleanMessage, cleanStack } from '@telafi/shared';
import { pool } from './db.ts';
import { log } from './log.ts';
import { slackSent, toSlack } from './slack.ts';

/** Sunucunun kendi hata türleri. `rejected`: uygulama, sunucunun kabul etmediği bir istek yolladı. */
export type ServerProblem = 'request' | 'rejected' | 'ai' | 'read' | 'explain' | 'insight' | 'pdf' | 'mail' | 'apple' | 'job' | 'crash';
type Problem = {
  source: 'app' | 'server'; kind: string; place?: string; message: string; stack?: string;
  userId?: string | null; version?: string; os?: string; at?: Date; n?: number;
};

const OLDEST = 30 * 86_400_000;
/** Çevrimdışıyken olan hata sonradan gelir. Saati bozuk telefonun tarihi kullanılmaz. */
const when = (at: Date | undefined, now = Date.now()) => (at && at.getTime() <= now && at.getTime() > now - OLDEST ? at : new Date(now));

/** Hatayı yönetim paneli için yazar, yeni ya da geri gelmişse Slack'e bildirir. Yazılamazsa asıl iş etkilenmez. */
export async function report(p: Problem): Promise<void> {
  const place = p.place ?? '';
  const message = cleanMessage(p.message) || 'Açıklamasız hata';
  const stack = cleanStack(p.stack ?? ''), at = when(p.at);
  const fingerprint = createHash('sha256').update([p.source, p.kind, place, message].join('\n')).digest('hex');
  const saved = await pool.query<{ before: Date | null }>(
    `with before as (select last_at from errors where fingerprint = $1), e as (
       insert into errors (fingerprint, source, kind, place, message, stack, first_at, last_at) values ($1, $2, $3, $4, $5, $6, $7, $7)
       on conflict (fingerprint) do update set stack = coalesce(nullif(excluded.stack, ''), errors.stack),
         first_at = least(errors.first_at, excluded.first_at), last_at = greatest(errors.last_at, excluded.last_at)
       returning id), h as (
     insert into error_hits (error_id, day, user_id, version, os, n, last_at)
     select id, ($7::timestamptz at time zone 'Europe/Istanbul')::date, (select id from users where id = $8), $9, $10, $11, $7 from e
     on conflict (error_id, day, user_id, version, os) do update set n = error_hits.n + excluded.n, last_at = greatest(error_hits.last_at, excluded.last_at))
     select (select last_at from before) as before`,
    [fingerprint, p.source, p.kind, place, message, stack, at, p.userId ?? null, p.version ?? '', p.os ?? '', p.n ?? 1],
  ).catch((e: Error) => log('warn', 'report_failed', { message: e.message }));
  if (saved) toSlack({ fingerprint, source: p.source, kind: p.kind, place, message, stack, version: p.version, os: p.os, at, before: saved.rows[0]!.before });
}

/** Sunucuda yakalanan bir hata ya da onu anlatan kısa bir cümle. */
export const reportCaught = (kind: ServerProblem, e: unknown, rest: Pick<Problem, 'place' | 'userId' | 'version'> = {}) =>
  report({ source: 'server', kind, ...(e instanceof Error ? { message: e.message || e.name, stack: e.stack } : { message: String(e) }), ...rest });

/** 1.0.3'ten önceki uygulama sürümünü söylemez; iOS'un eklediği derleme numarası sürümün çıktığı saatle karşılaştırılır. */
const BUILDS = [['202612240836', '1.0.2'], ['202612240635', '1.0.1'], ['202612220000', '1.0.0']] as const;
export function appVersion(header: string | undefined, userAgent: string | undefined): string {
  if (header && /^\d{1,3}(\.\d{1,3}){1,2}$/.test(header)) return header;
  const build = userAgent?.match(/^Telafi\/(\d{12}) /)?.[1];
  return BUILDS.find(([first]) => build && build >= first)?.[1] ?? '';
}

export const PROBLEM_DAYS = 90;
export async function forgetProblems() {
  await pool.query(`delete from error_hits where day < (now() at time zone 'Europe/Istanbul')::date - ${PROBLEM_DAYS}`);
  await pool.query('delete from errors e where not exists (select 1 from error_hits where error_id = e.id)');
}

/** Süreci düşüren hata da yazılsın. Sonra süreç yine kapanır, kapsayıcı yenisini başlatır. */
export function reportCrashes(place: string) {
  process.on('uncaughtException', async (e) => {
    log('error', 'crash', { place, message: e.message, stack: cleanStack(e.stack ?? '') });
    await Promise.race([reportCaught('crash', e, { place }).then(slackSent), new Promise((r) => setTimeout(r, 4000))]);
    process.exit(1);
  });
}
