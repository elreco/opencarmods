import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  timeout: 45000,
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node apps/server/index.mjs',
        url: 'http://127.0.0.1:4141/health',
        env: { PORT: '4141' },
      },
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:4141',
    viewport: { width: 1366, height: 768 },
  },
  projects: ['chromium', 'firefox', 'webkit'].map((name) => ({
    name,
    use: { browserName: name as 'chromium' | 'firefox' | 'webkit' },
  })),
})
