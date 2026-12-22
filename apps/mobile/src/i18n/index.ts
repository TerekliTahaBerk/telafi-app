import { isRtl, type Locale, pickLocale, translate, type Vars } from '@telafi/shared';
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import { useMemo } from 'react';
import { I18nManager } from 'react-native';
import { kv } from '@/data/db';
import { createStore } from '@/data/store';
import { inReadingDirection } from '@/lib/direction';
import { CATALOGS, type Key } from './catalogs';

export type { Key } from './catalogs';

const store = createStore<{ locale: Locale }>({ locale: kv.get('locale') ?? pickLocale(getLocales().map((l) => l.languageTag)) });
export const currentLocale = () => store.get().locale;
export const onLocaleChange = store.subscribe;

const text = (locale: Locale, key: Key, vars?: Vars) => inReadingDirection(translate(CATALOGS[locale], locale, key, vars), locale);

/** Ekran dışında (bildirim metni gibi) kullanılır; ekranlar `useT` kullanır. */
export const tr = (key: Key, vars?: Vars) => text(currentLocale(), key, vars);

export function useT() {
  const { locale } = store.use();
  return useMemo(() => ({ locale, t: (key: Key, vars?: Vars) => text(locale, key, vars) }), [locale]);
}

/** Arapça ile diğerleri arasında geçişte düzen aynalanır; bu ancak uygulama yeniden yüklenince olur. */
export async function applyDirection() {
  const locale = currentLocale();
  const rtl = isRtl(locale);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  if (I18nManager.isRTL === rtl || kv.get('direction') === locale) return;
  kv.set('direction', locale);
  await reloadAppAsync('dil yönü değişti');
}
export async function setLocale(locale: Locale) {
  kv.set('locale', locale);
  kv.remove('direction');
  store.set({ locale });
  await applyDirection();
}
