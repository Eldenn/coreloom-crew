// The web app in a real browser, on Crew as it is released: run `pnpm build` first.
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // Each worker starts a Crew, and a Crew synchronizes every project of its database: two of them on
  // the same one would undo each other's work.
  workers: 1,
  globalSetup: './e2e/setup.ts',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    locale: 'en-US',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], colorScheme: 'dark' } },
    { name: 'phone', use: { ...devices['Pixel 7'], colorScheme: 'light' } },
  ],
})
