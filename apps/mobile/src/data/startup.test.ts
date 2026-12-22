import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const data = dirname(fileURLToPath(import.meta.url));
const src = dirname(data);

/** Dosyanın açılışta kendisiyle birlikte yüklediği uygulama dosyaları. */
function imports(file: string): string[] {
  const code = readFileSync(file, 'utf8').replace(/^import type .*$/gm, '');
  return [...code.matchAll(/^import (?:[^'"]*? from )?'([^']+)'/gm)]
    .map(([, path]) => path!)
    .filter((path) => path.startsWith('@/') || path.startsWith('.'))
    .map((path) => (path.startsWith('@/') ? join(src, path.slice(2)) : join(dirname(file), path)))
    .flatMap((base) => [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].filter((f) => existsSync(f)).slice(0, 1));
}

// Ekranlar ilk açıldıklarında yüklenir. Kaydını kendi yapan bir veri dosyası yalnızca bir ekrandan
// çağrılırsa o ekran açılmadan çıkışta silinmez, defter değişince de çalışmaz.
it('çıkışı ya da defteri dinleyen her veri dosyası uygulama açılırken yüklenir', () => {
  const loaded = new Set<string>();
  const queue = [join(src, 'hooks/use-app-services.ts')];
  for (let file = queue.pop(); file; file = queue.pop()) {
    if (loaded.has(file)) continue;
    loaded.add(file);
    queue.push(...imports(file));
  }
  const listeners = readdirSync(data)
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .filter((f) => /^on(SignOut|NotebookChange|SessionChange|LocaleChange)\(/m.test(readFileSync(join(data, f), 'utf8')));
  expect(listeners.length).toBeGreaterThan(4);
  expect(listeners.filter((f) => !loaded.has(join(data, f)))).toEqual([]);
});
