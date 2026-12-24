import { PRODUCTS } from '@telafi/shared';
import {
  deepLinkToSubscriptions, ErrorCode, fetchProducts, finishTransaction, getAvailablePurchases, initConnection, type ProductSubscription, type Purchase,
  purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases,
} from 'expo-iap';
import { Platform } from 'react-native';
import type { Key } from '@/i18n';
import { api, failCode } from './api';
import { isOnline } from './network';
import { note } from './problems';
import { getMe, onSignOut, setMe } from './session';
import { createStore } from './store';

export type Period = keyof typeof PRODUCTS;
export type Offer = { id: string; displayPrice: string; price: number | null; currency: string };
type State = {
  offers: Record<Period, Offer> | null;
  loading: boolean;
  /** store: mağazanın penceresi açık, checking: ödeme sunucuda doğrulanıyor. */
  step: 'idle' | 'store' | 'checking';
  message: Key | null;
};
const store = createStore<State>({ offers: null, loading: false, step: 'idle', message: null });
export const usePurchases = store.use;

/** Sunucu şimdilik yalnızca App Store imzasını doğruluyor; Android'de satın alma açılmaz. */
const SUPPORTED = Platform.OS === 'ios';
const OURS = Object.values(PRODUCTS) as string[];

let connection: Promise<unknown> | null = null;
const connect = () => (connection ??= initConnection().catch((e) => { connection = null; throw e; }));

const inFlight = new Set<string>();
/** Mağaza penceresi kapandı ama işlenecek satın alma yok: düğme yeniden basılabilir olur. */
const release = () => { if (store.get().step === 'store') store.set({ step: 'idle' }); };
/** İşlem ancak sunucu hakkı verince kapatılır. Kapanmayan işlemi mağaza sonraki açılışta yeniden getirir. */
async function submit(purchase: Purchase, quiet: boolean): Promise<boolean> {
  const jws = purchase.purchaseToken;
  if (!jws || !getMe() || !OURS.includes(purchase.productId) || inFlight.has(purchase.id)) {
    release();
    return false;
  }
  if (purchase.purchaseState === 'pending') {
    store.set({ step: 'idle', message: 'plus.pending' });
    return false;
  }
  inFlight.add(purchase.id);
  if (!quiet) store.set({ step: 'checking', message: null });
  try {
    setMe(await api.purchase(jws));
    await finishTransaction({ purchase, isConsumable: false });
    store.set({ step: 'idle', message: null });
    return true;
  } catch (e) {
    const code = failCode(e);
    // Ödeme alındı ama hak verilmedi: en önemli hata budur.
    if (code !== 'offline') note('purchase', `Satın alma işlenmedi: ${code}`);
    if (!quiet) store.set({ step: 'idle', message: code === 'purchase_other_account' ? 'plus.other' : code === 'purchase_invalid' ? 'plus.failed' : 'plus.unverified' });
    return false;
  } finally {
    inFlight.delete(purchase.id);
  }
}

let listening = false;
/** Oturum açıkken bir kez kurulur: yarım kalan, aile onayı sonradan gelen ve yenilenen satın almalar buradan geçer. */
export async function startPurchases() {
  if (!SUPPORTED || !getMe()) return;
  if (!listening) {
    listening = true;
    purchaseUpdatedListener((p) => void submit(p, store.get().step !== 'store'));
    purchaseErrorListener((e) => {
      const quiet = e.code === ErrorCode.UserCancelled;
      const pending = e.code === ErrorCode.DeferredPayment || e.code === ErrorCode.Pending;
      if (!quiet && !pending) note('purchase', `${e.code}: ${e.message}`);
      store.set({ step: 'idle', message: quiet ? null : pending ? 'plus.pending' : 'plus.failed' });
    });
  }
  await connect();
  if (getMe()?.plan === 'free') for (const p of await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true })) await submit(p, true);
}

const toOffer = (p: ProductSubscription): Offer => ({ id: p.id, displayPrice: p.displayPrice, price: p.price ?? null, currency: p.currency });
/** Fiyat yalnızca mağazadan gelir. İki ürün de gelmezse ekran bunu açıkça söyler. */
export async function loadOffers() {
  if (store.get().offers || store.get().loading) return;
  store.set({ loading: true });
  try {
    if (!SUPPORTED) return;
    await connect();
    const list = ((await fetchProducts({ skus: OURS, type: 'subs' })) ?? []) as ProductSubscription[];
    const monthly = list.find((p) => p.id === PRODUCTS.monthly);
    const yearly = list.find((p) => p.id === PRODUCTS.yearly);
    if (monthly && yearly) store.set({ offers: { monthly: toOffer(monthly), yearly: toOffer(yearly) } });
    else if (isOnline()) note('purchase', `Mağazadan fiyat gelmedi (${list.length} ürün)`);
  } catch (e) {
    // `offers` boş kalır, ekran "mağazaya ulaşamadık" der.
    if (isOnline()) note('purchase', e);
  } finally {
    store.set({ loading: false });
  }
}

export async function buy(period: Period) {
  const me = getMe();
  if (!me || store.get().step !== 'idle') return;
  store.set({ step: 'store', message: null });
  try {
    const sku = PRODUCTS[period];
    const bought = await requestPurchase({ type: 'subs', request: { apple: { sku, appAccountToken: me.appAccountToken } } });
    // Satın alma dinleyiciye de gelir; hangisi önce işlerse öbürü boş geçer.
    for (const p of [bought ?? []].flat()) if (store.get().step === 'store') await submit(p, false);
    release();
  } catch (e) {
    const code = (e as { code?: string }).code;
    // Mağazanın hatası dinleyiciye de gelir, orada yazılır.
    if (!code) note('purchase', e);
    if (store.get().step === 'store') store.set({ step: 'idle', message: code === ErrorCode.UserCancelled ? null : store.get().message ?? 'plus.failed' });
  }
}

export async function restore() {
  if (!SUPPORTED || store.get().step !== 'idle') return;
  store.set({ step: 'checking', message: null });
  try {
    await connect();
    await restorePurchases();
    const mine = (await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true })).filter((p) => OURS.includes(p.productId));
    let ok = false;
    for (const p of mine) ok = (await submit(p, false)) || ok;
    if (ok) store.set({ step: 'idle', message: 'plus.restored' });
    else if (!mine.length) store.set({ step: 'idle', message: 'plus.nothing' });
  } catch (e) {
    const cancelled = (e as { code?: string }).code === ErrorCode.UserCancelled;
    if (!cancelled) note('purchase', e);
    store.set({ message: cancelled ? null : 'plus.store.title' });
  } finally {
    store.set({ step: 'idle' });
  }
}

export const manageSubscription = () => deepLinkToSubscriptions({ skuAndroid: PRODUCTS.yearly, packageNameAndroid: 'com.digiones.telafi' });
export const clearPurchaseMessage = () => store.set({ message: null });
onSignOut(() => store.set({ step: 'idle', message: null }));
