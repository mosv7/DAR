import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 120000,
  workers: 1,
  use: {
    actionTimeout: 12000,
    baseURL: 'http://127.0.0.1:5187',
    viewport: { width: 1366, height: 768 },
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 5187 --strictPort',
    url: 'http://127.0.0.1:5187',
  },
})
