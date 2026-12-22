import { translate, type Vars } from '@telafi/shared';
import { tr } from './tr';

export type Key = keyof typeof tr;
/** Uygulamadaki her metin `tr.ts` dosyasındadır; uygulama yalnızca Türkçedir. */
export const t = (key: Key, vars?: Vars) => translate(tr, key, vars);
