import { execFileSync } from 'node:child_process'
import { expect, type Page, test } from '@playwright/test'

const EMAIL = 'ada@coreloom.test'
const PASSWORD = 'correct-Horse-battery-9'

/** With the code that `coreloom hub unlock` prints. */
async function unlock(page: Page): Promise<void> {
  const ask = ['exec', 'coreloom-hub-hub-1', 'node', 'ace.js', 'hub:unlock']
  const answer = execFileSync('docker', ask, { encoding: 'utf8' })
  await page.getByLabel('Code').fill(/[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(answer)?.[0] ?? '')
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
}

test('is installed by the Hub, and opens with the account of the Hub', async ({ page }) => {
  await page.goto('/')
  await unlock(page)
  await page.goto('/catalog')
  await page.getByRole('link', { name: 'Install Coreloom Crew' }).click()
  await expect(page.getByText('Needed by Coreloom Crew')).toBeVisible()
  await page.getByRole('button', { name: 'Install' }).click()
  await expect(page.getByRole('heading', { name: 'Coreloom Crew is installed' })).toBeVisible({
    timeout: 300_000,
  })

  await page.getByRole('link', { name: 'My apps' }).click()
  await page.getByRole('link', { name: 'Create my account' }).click()
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Create my account' }).click()
  await expect(page.getByText('It is saved.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('link', { name: 'Continue with your Coreloom account' }).click()
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'My apps' })).toBeVisible()

  // Already known there: nothing more is asked.
  const crew =
    (await page.getByRole('link', { name: 'Open Coreloom Crew' }).getAttribute('href')) ?? ''
  await page.goto(`${crew}/projects?new=true`)
  await page.getByRole('link', { name: 'Continue with your Coreloom account' }).click()
  await page.getByLabel('Name').fill('Billing')
  await page.getByLabel('Prefix').fill('BILL')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await page.getByRole('link', { name: 'New task' }).click()
  await page.getByLabel('Title').fill('Send the invoices')
  await page.getByRole('button', { name: 'Create the task' }).click()
  await expect(page.getByRole('heading', { name: 'BILL-1 Send the invoices' })).toBeVisible()

  // The real GitHub answers to it: an installed app can go out.
  await page.goto(`${crew}/settings`)
  await page.getByLabel('Access token').first().fill('not-a-token')
  await page.getByRole('button', { name: 'Connect' }).first().click()
  await expect(page.getByText('The token is wrong or has expired.')).toBeVisible()

  await page.goto('/apps/coreloom-crew')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText('Stopped')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByText('Running')).toBeVisible({ timeout: 120_000 })
  // Still signed in, with what people wrote.
  await page.goto(`${crew}/projects`)
  await expect(page.getByRole('heading', { name: 'Billing' })).toBeVisible()

  // Signing out of the Hub signs out of Crew too.
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Open the Hub' })).toBeVisible()
  await expect(async () => {
    await page.goto(`${crew}/projects`)
    await expect(page.getByRole('link', { name: /Coreloom account/ })).toBeVisible({
      timeout: 2000,
    })
  }).toPass({ timeout: 20_000 })
})
