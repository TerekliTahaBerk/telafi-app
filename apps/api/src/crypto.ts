import { createHmac, createPrivateKey, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from './env.ts';

export const hash = (purpose: string, value: string) => createHmac('sha256', env.APP_SECRET).update(`${purpose}\0${value}`).digest('base64url');
export const newToken = () => randomBytes(32).toString('base64url');
export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
export function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const PEM = 'PRIVATE KEY';
/** Sunucu paneline girilen anahtar satırlarını ya da BEGIN/END başlığını yitirebilir; gövdesinden yeniden kurulur. */
export const pemKey = (key: string) =>
  `-----BEGIN ${PEM}-----\n${key.replace(/-----[A-Z ]+-----|\\n|\s/g, '').replace(/.{64}(?!$)/g, '$&\n')}\n-----END ${PEM}-----\n`;
export function keyState(key: string | undefined) {
  if (!key) return 'missing';
  try {
    createPrivateKey(pemKey(key));
    return 'ready';
  } catch {
    return 'invalid';
  }
}

const FILE_TTL = 15 * 60;
/** Depodaki dosya için kısa süreli imzalı adres. Depo dışarıya hiç açılmaz. */
export function signedFileUrl(key: string, now = Date.now()) {
  // Adres 15 dakikalık dilimlerde sabit kalır; uygulama önbelleği boşuna yenilenmez.
  const exp = (Math.floor(now / 1000 / FILE_TTL) + 2) * FILE_TTL;
  const k = Buffer.from(key).toString('base64url');
  return `${env.PUBLIC_URL}/dosya/${k}?e=${exp}&s=${hash('file', `${k}.${exp}`)}`;
}
export function verifyFileUrl(k: string, exp: string, sig: string, now = Date.now()): string | null {
  if (!same(sig, hash('file', `${k}.${exp}`)) || Number(exp) * 1000 < now) return null;
  return Buffer.from(k, 'base64url').toString();
}
