import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

test('brings in the issues of a GitLab people host', async ({ page, github, gitlab }) => {
  github.reset()
  github.addRepository('ada/site')
  gitlab.reset()
  const app = gitlab.addProject('team/tools/app')
  gitlab.open(app, { title: 'Sign in', description: 'With an account.' })
  await signIn(page)
  await page.goto('/settings')
  const section = page
    .locator('form')
    .filter({ has: page.getByRole('heading', { name: 'GitLab' }) })
  const create = section.getByRole('link', { name: 'Create a token on GitLab' })
  await expect(create).toHaveAttribute('href', /^https:\/\/gitlab\.com\/.*scopes=api/)

  await section.getByLabel('Address of the server').fill('gitlab.example.com')
  await section.getByLabel('Access token').fill(gitlab.token)
  await section.getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByText('Write a whole address')).toBeVisible()
  await section.getByLabel('Address of the server').fill(`${gitlab.url}/`)
  await expect(create).toHaveAttribute('href', new RegExp(`^${gitlab.url}/-/user_settings`))
  await section.getByRole('button', { name: 'Connect' }).click()
  await expect(section.getByText(`Connected as ada · ${new URL(gitlab.url).host}`)).toBeVisible()
  await expect(section.getByLabel('Access token')).toHaveValue('')
  await expectAccessible(page)

  await page.locator('form').first().getByLabel('Access token').fill(github.token)
  await page.locator('form').first().getByRole('button', { name: 'Connect' }).click()
  await expect(page.getByText('Connected as ada')).toHaveCount(2)

  await page.goto('/projects?new=true')
  const repositories = page.getByLabel('Begin from a repository')
  await expect(repositories.locator('option')).toHaveText(['None', 'ada/site', 'team/tools/app'])
  await repositories.selectOption('team/tools/app')
  await expect(page.getByLabel('Name')).toHaveValue('app')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Create the project' }).click()
  await page.getByRole('link', { name: 'APP-1 Sign in' }).click()
  await expect(page.getByRole('link', { name: 'GitLab #1' })).toBeVisible()
  await page.getByLabel('State').selectOption('Done')
  await expect.poll(() => app.issues[0]?.state).toBe('closed')
})
