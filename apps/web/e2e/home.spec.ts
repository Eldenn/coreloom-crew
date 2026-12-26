import { expect, test } from '@playwright/test'
import { expectAccessible } from './accessible'

test('opens, in both languages', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await page.goto('/')
  await expect(page.getByText('It is running.')).toBeVisible()
  await expect(page.getByText(/^Version /)).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Français' }).click()
  await expect(page.getByText('Tout fonctionne.')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await page.reload()
  await expect(page.getByText('Tout fonctionne.')).toBeVisible()
  expect(problems).toEqual([])
})

test('says when nothing answers, and recovers', async ({ page }) => {
  await page.route('**/api/health', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Coreloom Crew does not answer' })).toBeVisible()
  await expectAccessible(page)
  await page.unroute('**/api/health')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('It is running.')).toBeVisible()
})

test('leads back from an unknown address', async ({ page }) => {
  await page.goto('/nowhere')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Back to the home page' }).click()
  await expect(page.getByText('It is running.')).toBeVisible()
})
