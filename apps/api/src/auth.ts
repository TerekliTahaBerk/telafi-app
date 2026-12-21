import { CODE_MINUTES, type Locale } from '@telafi/shared';
import { hash, newCode, newToken, same } from './crypto.ts';
import { one, pool, tx } from './db.ts';
import { env } from './env.ts';
import { ApiFail } from './errors.ts';
import { limit } from './limit.ts';
import { codeMail, sendMail } from './mail.ts';
import { fillReviewAccount } from './review-sample.ts';

const MAX_ATTEMPTS = 5;
const SESSION_DAYS = 180;
const reviewer = (email: string) => Boolean(env.REVIEW_EMAIL && env.REVIEW_CODE && env.REVIEW_CODE.length >= 6 && email === env.REVIEW_EMAIL);
const codeHash = (email: string, code: string) => hash('code', `${email}\0${code}`);

export async function requestCode(email: string, ip: string, locale: Locale) {
  const who = hash('rate', email);
  await limit(`code-ip:${hash('rate', ip)}`, 30, 3600);
  await limit(`code:${who}`, 6, 3600);
  if (reviewer(email)) return;
  const code = newCode();
  const id = await tx(async (c) => {
    // Yalnızca son gönderilen kod geçerlidir.
    await c.query('update login_codes set used_at = now() where email = $1 and used_at is null', [email]);
    const r = await one(c, `insert into login_codes (email, code_hash, expires_at) values ($1,$2, now() + make_interval(mins => $3)) returning id`, [email, codeHash(email, code), CODE_MINUTES]);
    return r!.id as string;
  });
  try {
    await sendMail(codeMail(email, code, locale));
  } catch (e) {
    await pool.query('delete from login_codes where id = $1', [id]);
    throw e;
  }
}

async function checkCode(email: string, code: string) {
  if (reviewer(email)) {
    await limit(`review:${hash('rate', email)}`, 20, 3600);
    return same(code, env.REVIEW_CODE!) ? null : ('code_wrong' as const);
  }
  // Hata döndürürken de deneme sayısı yazılmalı; bu yüzden işlem içinde hata fırlatılmaz.
  return tx(async (c) => {
    const r = await one(c, `select id, code_hash, attempts, expires_at > now() as live from login_codes
      where email = $1 and used_at is null order by id desc limit 1 for update`, [email]);
    if (!r?.live) return 'code_expired' as const;
    if (r.attempts >= MAX_ATTEMPTS) return 'code_locked' as const;
    if (!same(r.code_hash, codeHash(email, code))) {
      await c.query('update login_codes set attempts = attempts + 1 where id = $1', [r.id]);
      return r.attempts + 1 >= MAX_ATTEMPTS ? ('code_locked' as const) : ('code_wrong' as const);
    }
    await c.query('update login_codes set used_at = now() where id = $1', [r.id]);
    return null;
  });
}

export async function verifyCode(email: string, code: string, ip: string, locale: Locale, timeZone: string) {
  await limit(`verify-ip:${hash('rate', ip)}`, 60, 3600);
  const fail = await checkCode(email, code);
  if (fail) throw new ApiFail(fail);
  const token = newToken();
  const userId = await tx(async (c) => {
    const u = await one(c, `insert into users (email, locale, time_zone, is_reviewer) values ($1,$2,$3,$4)
      on conflict (email) do update set time_zone = excluded.time_zone returning id`, [email, locale, timeZone, reviewer(email)]);
    await c.query('insert into sessions (user_id, token_hash, expires_at) values ($1,$2, now() + make_interval(days => $3))', [u!.id, hash('session', token), SESSION_DAYS]);
    if (reviewer(email)) await fillReviewAccount(c, u!.id);
    return u!.id as string;
  });
  return { token, userId };
}

export async function sessionUser(token: string): Promise<string | null> {
  const r = await one(pool, `select user_id, last_used_at < now() - interval '1 day' as stale from sessions where token_hash = $1 and expires_at > now()`, [hash('session', token)]);
  if (!r) return null;
  if (r.stale) await pool.query('update sessions set last_used_at = now(), expires_at = now() + make_interval(days => $2) where token_hash = $1', [hash('session', token), SESSION_DAYS]);
  return r.user_id;
}
export const logout = (token: string) => pool.query('delete from sessions where token_hash = $1', [hash('session', token)]);
