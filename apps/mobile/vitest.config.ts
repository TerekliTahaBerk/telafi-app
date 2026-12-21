import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Yalnızca saf mantık denenir: `src/lib` ve kataloglar. Ekranlar simülatörde denenir. */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['src/**/*.test.ts'], env: { TZ: 'Europe/Istanbul' } },
});
