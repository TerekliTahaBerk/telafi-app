import { Appearance, Settings, useColorScheme } from 'react-native';
import { createStore } from './store';

export const LOOKS = ['auto', 'light', 'dark'] as const;
export type Look = (typeof LOOKS)[number];
/** Aynı kaydı `modules/look` da okur; pencereyi ilk kare çizilmeden doğru temaya geçirir. */
const KEY = 'look';
const read = (): Look => LOOKS.find((l) => l === Settings.get(KEY)) ?? 'auto';

const store = createStore({ look: read() });
if (store.get().look !== 'auto') Appearance.setColorScheme(store.get().look);

export const getLook = () => store.get().look;
export const useLook = () => store.use().look;
export function chooseLook(look: Look) {
  Settings.set({ [KEY]: look });
  Appearance.setColorScheme(look);
  store.set({ look });
}

export const isDark = (look: Look, phone: string | null | undefined) => (look === 'auto' ? phone === 'dark' : look === 'dark');
/** Renkler kendiliğinden değişir; bu yalnızca iki temada ayrı çizilen şeyler için. */
export const useDark = () => isDark(useLook(), useColorScheme());
