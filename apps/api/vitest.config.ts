import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./test/setup.ts'],
    env: {
      NODE_ENV: 'test',
      APP_SECRET: 'yalnizca-test-icin-kullanilan-sir-0123456789',
      LOCAL_STORAGE_DIR: 'tmp/test-depo',
      PUBLIC_URL: 'http://telafi.test',
      REVIEW_EMAIL: 'inceleme@telafi.test',
      REVIEW_CODE: '424242',
    },
  },
});
