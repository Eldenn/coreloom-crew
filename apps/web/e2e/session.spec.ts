import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

const signInLink = { name: 'Continue with your Coreloom account' }

test('signs in, then comes back to the page people wanted', async ({ page }) => {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await page.goto('/projects?from=mail')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveTitle('Sign in · Coreloom Crew')
  await expect(page.getByText(/^Version /)).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('link', signInLink).click()
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible()
  await expect(page).toHaveURL(/\/projects\?from=mail$/)
  await expect(page).toHaveTitle('Projects · Coreloom Crew')
  await expectAccessible(page)
  expect(problems).toEqual([])

  await page.goto('/login?redirect=//example.com')
  await expect(page).toHaveURL(/\/projects$/)
})

test('signs out', async ({ page, person, logto, isMobile }) => {
  // The real one brings people back here.
  await page.route(`${logto.issuer}/session/end**`, (route) =>
    route.fulfill({ status: 303, headers: { location: '/' } }).catch(() => route.abort()),
  )
  await signIn(page)
  if (isMobile) await page.getByRole('button', { name: 'Toggle sidebar' }).click()
  await page.getByRole('button', { name: person.email }).click()
  const leaving = page.waitForRequest(`${logto.issuer}/session/end**`)
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await leaving
  await page.goto('/projects')
  await expect(page.getByRole('link', signInLink)).toBeVisible()
})

test('leaves the page once signed out of another app', async ({ page, person, logto, crewUrl }) => {
  await signIn(page)
  const response = await fetch(`${crewUrl}/auth/backchannel-logout`, {
    method: 'POST',
    body: new URLSearchParams({ logout_token: await logto.logoutToken(person.sub) }),
  })
  expect(response.status).toBe(204)
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true })),
  )
  await expect(page.getByRole('link', signInLink)).toBeVisible()
  await page.getByRole('link', signInLink).click()
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible()
})

test('says why nobody signed in', async ({ page, logto }) => {
  logto.person = null
  await page.goto('/')
  await page.getByRole('link', signInLink).click()
  await expect(page.getByRole('alert')).toContainText('The sign-in was cancelled.')
  await expectAccessible(page)
})
