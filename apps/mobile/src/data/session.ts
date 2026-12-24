import type { Me } from '@telafi/shared';
import * as SecureStore from 'expo-secure-store';
import { getCalendars } from 'expo-localization';
import { keepsPhoneData } from '@/lib/access';
import { api, failCode, onUnauthorized, setToken } from './api';
import { kv, local } from './db';
import { createStore } from './store';

const KEY = 'oturum';
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
export const deviceTimeZone = () => getCalendars()[0].timeZone ?? 'Europe/Istanbul';

type Session = { me: Me | null };
function restore(): Session {
  const token = SecureStore.getItem(KEY, OPTIONS);
  const me = kv.get('me');
  if (token && me) {
    setToken(token);
    return { me };
  }
  // Anahtar zinciri uygulama silinince temizlenmez; yeni kurulum eski oturumla açılmasın.
  if (token) void SecureStore.deleteItemAsync(KEY, OPTIONS);
  return { me: null };
}

const store = createStore<Session>(restore());
export const useMe = () => store.use().me;
export const getMe = () => store.get().me;
export const onSessionChange = store.subscribe;

export function setMe(me: Me) {
  if (!store.get().me) return;
  kv.set('me', me);
  store.set({ me });
}

export async function signIn(email: string, code: string) {
  const r = await api.verify(email, code, deviceTimeZone());
  if (!keepsPhoneData(kv.get('me'), r.me)) await clearPhone();
  await SecureStore.setItemAsync(KEY, r.token, OPTIONS);
  setToken(r.token);
  kv.set('me', r.me);
  store.set({ me: r.me });
}

const cleaners: (() => void | Promise<void>)[] = [];
/** Çıkışta temizlenecek her yer kendini buraya ekler: defter, fotoğraf sırası, bildirimler. */
export const onSignOut = (fn: () => void | Promise<void>) => void cleaners.push(fn);

async function clearPhone() {
  local.clear();
  // Biri hata verse de kalanlar temizlenir.
  for (const fn of cleaners) await (async () => fn())().catch(failCode);
}

async function endSession() {
  setToken(null);
  await SecureStore.deleteItemAsync(KEY, OPTIONS).catch(() => {});
  await clearPhone();
  store.set({ me: null });
}
onUnauthorized(() => void endSession());

export async function signOut() {
  await api.logout().catch(() => {});
  await endSession();
}
export async function deleteAccount() {
  await api.deleteMe();
  await endSession();
}

let lastTimeZone: string | null = null;
/** Saat dilimi telefonda değiştiyse sunucuya bildirir; tekrar günü ona göre hesaplanır. */
export async function refreshMe() {
  const me = await api.me();
  const timeZone = deviceTimeZone();
  setMe(lastTimeZone !== timeZone ? await api.updateMe({ timeZone }) : me);
  lastTimeZone = timeZone;
}
