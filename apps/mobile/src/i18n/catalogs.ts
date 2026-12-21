import type { Catalog, Entry, Locale } from '@telafi/shared';
import { ar } from './ar';
import { de } from './de';
import { en } from './en';
import { ru } from './ru';
import { tr } from './tr';

export type Key = keyof typeof tr;
/** Türkçe katalogda olan her anahtar diğer dillerde de olmak zorunda. */
export type Translation = Record<Key, Entry>;
export const CATALOGS: Record<Locale, Catalog> = { tr, en, de, ar, ru };
