import type { Locale } from './exams.ts';

export type PluralForm = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
export type Entry = string | Partial<Record<PluralForm, string>> & { other: string };
export type Catalog = Record<string, Entry>;
export type Vars = Record<string, string | number>;

/** Hermes'te Intl.PluralRules her sürümde tam değil; beş dilin CLDR kuralları burada. */
export function pluralForm(locale: Locale, n: number): PluralForm {
  const i = Math.abs(n);
  const m10 = i % 10;
  const m100 = i % 100;
  switch (locale) {
    case 'ru':
      if (m10 === 1 && m100 !== 11) return 'one';
      if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return 'few';
      return 'many';
    case 'ar':
      if (i === 0) return 'zero';
      if (i === 1) return 'one';
      if (i === 2) return 'two';
      if (m100 >= 3 && m100 <= 10) return 'few';
      if (m100 >= 11) return 'many';
      return 'other';
    default:
      return i === 1 ? 'one' : 'other';
  }
}

export function translate(catalog: Catalog, locale: Locale, key: string, vars: Vars = {}): string {
  const entry = catalog[key];
  if (entry === undefined) throw new Error(`Çeviri yok: ${locale}/${key}`);
  let s: string;
  if (typeof entry === 'string') s = entry;
  else s = entry[pluralForm(locale, Number(vars.n ?? 0))] ?? entry.other;
  return s.replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));
}

/** Test yardımcısı: iki katalog arasındaki eksik anahtar, fazla anahtar ve farklı değişkenler. */
export function compareCatalogs(base: Catalog, other: Catalog): string[] {
  const problems: string[] = [];
  const names = (e: Entry) =>
    [...new Set((typeof e === 'string' ? e : Object.values(e).join(' ')).match(/\{\w+\}/g) ?? [])].sort().join(',');
  for (const [k, e] of Object.entries(base)) {
    const o = other[k];
    if (o === undefined) { problems.push(`eksik: ${k}`); continue; }
    const forms = typeof o === 'string' ? [o] : Object.values(o);
    if (forms.some((f) => !f?.trim())) problems.push(`boş: ${k}`);
    if (names(e) !== names(o)) problems.push(`değişken farkı: ${k} (${names(e)} / ${names(o)})`);
  }
  for (const k of Object.keys(other)) if (!(k in base)) problems.push(`fazla: ${k}`);
  return problems;
}
