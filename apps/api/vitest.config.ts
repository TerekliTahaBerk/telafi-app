import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const chromium = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));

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
      ALLOW_XCODE_IAP: '1',
      CHROMIUM_PATH: chromium ?? '',
    },
  },
});
