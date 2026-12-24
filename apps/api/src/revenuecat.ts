import { env } from './env.ts';
import { log } from './log.ts';

/**
 * Apple tek bir bildirim adresi kabul ediyor, o da bizimki. Gelir panelini beslemek için doğrulanmış bildirimi RevenueCat'e olduğu gibi yollar.
 * Plus'ı RevenueCat değil sunucumuz açıp kapatır; orası durursa yalnızca panel gecikir.
 */
export async function revenuecatJob(signedPayload: string) {
  const url = env.REVENUECAT_APPLE_URL;
  if (!url) return;
  const res = await fetch(url, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ signedPayload }), signal: AbortSignal.timeout(20_000),
  }).catch((e: Error) => { throw new Error(`revenuecat ${e.name}`); }); // Adres projeye özel, günlüğe yazılmaz.
  if (!res.ok) throw new Error(`revenuecat ${res.status}`);
  log('info', 'revenuecat_sent');
}
