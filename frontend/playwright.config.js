import { defineConfig } from '@playwright/test';

const demoUrl = process.env.TITANIC_DEMO_URL;

export default defineConfig({
  testDir: './tests',
  use: { baseURL: demoUrl || 'http://127.0.0.1:5173' },
  webServer: demoUrl ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
  },
});
