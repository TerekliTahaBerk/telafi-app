import type { AppProblem } from '@telafi/shared';
import { AppState, Platform } from 'react-native';
import { addProblem, dropSent, toProblem } from '@/lib/problems';
import { API_URL, authHeaders, onMiss, onUnexpected } from './api';
import { kv } from './db';
import { isOnline, onReconnect } from './network';

/**
 * Uygulamada çıkan hatalar. Önce telefona yazılır, sonra Telafi sunucusuna gider; araya başka bir servis girmez.
 * Soru, cevap ve e-posta adresi kayda girmez. iOS'un kendisinin düşürdüğü uygulama buraya ulaşamaz, onu App Store Connect gösterir.
 */
const OS = `${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${Platform.Version}`;

let place = '';
/** Açık ekranın yol kalıbı; içindeki numara yazılmaz. */
export const atPlace = (path: string) => { place = path; };

let timer: ReturnType<typeof setTimeout> | undefined;
const later = () => {
  clearTimeout(timer);
  timer = setTimeout(() => void sendProblems(), 3000);
};
export function note(kind: AppProblem, e: unknown) {
  // Hatayı yazarken çıkan hata yeni bir hata doğurmasın.
  try {
    kv.set('problems', addProblem(kv.get('problems') ?? [], toProblem(kind, place, e)));
    later();
  } catch { /* telefonun veritabanı açılmıyorsa yazacak yer yoktur */ }
}

let sending = false;
export async function sendProblems() {
  const errors = kv.get('problems') ?? [];
  if (!errors.length || sending) return;
  sending = true;
  try {
    const r = await fetch(`${API_URL}/v1/errors`, { method: 'POST', headers: { ...authHeaders(), 'content-type': 'application/json' }, body: JSON.stringify({ os: OS, errors }) });
    // Sunucunun kabul etmediği kayıt bir daha gönderilse de kabul edilmez.
    if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) kv.set('problems', dropSent(kv.get('problems') ?? [], errors));
  } catch { /* bağlantı gelince ya da sonraki açılışta yeniden denenir */ } finally {
    sending = false;
  }
}

/** Arka plana geçince iOS süren isteği keser; bu, sunucuya ulaşılamadığı anlamına gelmez. */
let back = 0;
AppState.addEventListener('change', (s) => {
  if (s !== 'active') return;
  back = Date.now();
  later();
});
onReconnect(later);
onUnexpected((e) => note('action', e));
onMiss((message, since) => { if (isOnline() && AppState.currentState === 'active' && since >= back) note('unreachable', message); });

const before = ErrorUtils.getGlobalHandler();
ErrorUtils.setGlobalHandler((e, fatal) => {
  note(fatal ? 'crash' : 'error', e);
  before(e, fatal);
});
// Geliştirirken React Native bunu kendisi kurar ve hatayı ekranda gösterir.
type Hermes = { enablePromiseRejectionTracker?: (o: { allRejections: boolean; onUnhandled: (id: number, e: unknown) => void }) => void };
if (!__DEV__) (globalThis as { HermesInternal?: Hermes }).HermesInternal?.enablePromiseRejectionTracker?.({ allRejections: true, onUnhandled: (_, e) => note('error', e) });
later();
