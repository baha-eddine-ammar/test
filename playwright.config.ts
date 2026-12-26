import { defineConfig } from '@playwright/test'

const live = process.env.SITE_URL
const local = 'http://127.0.0.1:4173/test/'

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.ts/,
  workers: 2,
  timeout: 45_000,
  use: {
    baseURL: live || local,
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', timezoneId: 'Africa/Tunis' } },
    { name: 'webkit', use: { browserName: 'webkit', timezoneId: 'America/Los_Angeles' } },
  ],
  webServer: live ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: local,
    reuseExistingServer: false,
  },
})
