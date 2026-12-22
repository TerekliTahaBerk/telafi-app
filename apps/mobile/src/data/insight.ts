import type { Insight } from '@telafi/shared';
import { onLocaleChange } from '@/i18n';
import { kv } from './db';
import { onSignOut } from './session';
import { createStore } from './store';

const store = createStore<{ insight: Insight | null }>({ insight: kv.get('insight') });
/** Son gelen içgörü. İçgörü ekranı yenisi gelene kadar bunu gösterir, defterdeki not da buradan okunur. */
export const useInsight = () => store.use().insight;
export const getInsight = () => store.get().insight;
export function putInsight(insight: Insight) {
  kv.set('insight', insight);
  store.set({ insight });
}

// Cümleleri sunucu hesabın dilinde yazar; dil değişince saklanan yanlış dilde kalır.
onLocaleChange(() => {
  kv.remove('insight');
  store.set({ insight: null });
});
onSignOut(() => store.set({ insight: null }));
