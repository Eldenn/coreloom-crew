// Crew installed by a real Hub: see scripts/test-installed.sh.
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e-installed',
  workers: 1,
  timeout: 600_000,
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: { ...devices['Desktop Chrome'], baseURL: process.env.HUB_URL, locale: 'en-US' },
})
