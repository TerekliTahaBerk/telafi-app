/** Tek satır JSON. Mail adresi, soru metni ve anahtar yazılmaz; çağıran yalnızca kimlik ve sayı verir. */
export function log(level: 'info' | 'warn' | 'error', event: string, data: Record<string, unknown> = {}) {
  if (process.env.NODE_ENV === 'test' && level === 'info') return;
  console[level === 'info' ? 'log' : level](JSON.stringify({ t: new Date().toISOString(), level, event, ...data }));
}
