export type Entry = string | { one: string; other: string };
export type Vars = Record<string, string | number>;

/** Metni bulur ve değişkenleri yerine koyar. `one` yalnızca {n} 1 olduğunda ayrı bir cümle gerekiyorsa verilir. */
export function translate(catalog: Record<string, Entry>, key: string, vars: Vars = {}): string {
  const entry = catalog[key];
  if (entry === undefined) throw new Error(`Metin yok: ${key}`);
  const s = typeof entry === 'string' ? entry : vars.n === 1 ? entry.one : entry.other;
  return s.replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all));
}
