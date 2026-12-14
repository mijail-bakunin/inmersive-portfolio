import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 120000,
  expect: { timeout: 15000 },
  use: {
    baseURL: process.env.APP_URL || 'http://127.0.0.1:3193',
    viewport: { width: 980, height: 630 },
    launchOptions: { executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    screenshot: 'only-on-failure',
  },
  webServer: process.env.APP_URL
    ? undefined
    : {
        command: 'npm run start -- --hostname 127.0.0.1 --port 3193',
        url: 'http://127.0.0.1:3193',
        reuseExistingServer: false,
      },
})
