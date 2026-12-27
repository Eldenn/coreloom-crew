import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

test('brings in the issues of a repository, and follows them', async ({ page, github }) => {
  github.reset()
  github.addRepository('ada/app')
  github.open('ada/app', { title: 'Sign in', body: 'With an account.' })
  github.open('ada/app', { title: 'Sign out', state: 'closed', state_reason: 'completed' })
  await signIn(page)

  await page.getByRole('link', { name: 'New project' }).click()
  await page.getByRole('link', { name: 'Open the settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Create a token on GitHub' })).toHaveAttribute(
    'href',
    /issues=write/,
  )
  await page.getByLabel('Access token').first().fill('wrong')
  await page.getByRole('button', { name: 'Connect' }).first().click()
  await expect(page.getByText('The token is wrong or has expired.')).toBeVisible()
  await expectAccessible(page)
  await page.getByLabel('Access token').first().fill(github.token)
  await page.getByRole('button', { name: 'Connect' }).first().click()
  await expect(page.getByText('Connected as ada')).toBeVisible()
  await expect(page.getByLabel('Access token').first()).toHaveValue('')

  await page.goto('/projects?new=true')
  await page.getByLabel('Begin from a repository').selectOption('ada/app')
  await expect(page.getByLabel('Name')).toHaveValue('app')
  await expect(page.getByLabel('Prefix')).toHaveValue('APP')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Create the project' }).click()
  await page.getByRole('main').getByRole('link', { name: 'List' }).click()
  await page.getByLabel('State').selectOption('Closed tasks')
  await expect(page.getByRole('heading', { name: '1 task', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear the filters' }).click()
  await expect(page.getByText('Synchronized now')).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('link', { name: 'APP-1 Sign in' }).click()
  await expect(page.getByText('With an account.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'GitHub #1' })).toHaveAttribute(
    'href',
    'https://github.com/ada/app/issues/1',
  )
  await expectAccessible(page)
  await page.getByLabel('State').selectOption('Canceled')
  await expect.poll(() => github.repositories.get('ada/app')?.issues[0]?.state).toBe('closed')

  await page.goBack()
  await expect(page.getByRole('heading', { name: '0 tasks' })).toBeVisible()
  github.edit('ada/app', 1, { title: 'Sign in again', state: 'open', state_reason: 'reopened' })
  await page.getByRole('button', { name: 'Synchronize' }).click()
  await expect(page.getByRole('link', { name: 'APP-1 Sign in again' })).toBeVisible()

  await page.getByRole('link', { name: 'New task' }).click()
  await page.getByLabel('Title').fill('From Crew')
  await page.getByRole('button', { name: 'Create the task' }).click()
  await page.getByRole('button', { name: 'Create the issue on GitHub' }).click()
  await expect(page.getByRole('link', { name: 'GitHub #3' })).toBeVisible()
  expect(github.repositories.get('ada/app')?.issues).toHaveLength(3)
})

test('says when it is not up to date, and lets go of a repository', async ({ page, github }) => {
  github.reset()
  github.addRepository('ada/app')
  github.open('ada/app', { title: 'Sign in' })
  await signIn(page)
  await page.goto('/settings')
  await page.getByLabel('Access token').first().fill(github.token)
  await page.getByRole('button', { name: 'Connect' }).first().click()
  await expect(page.getByText('Connected as ada')).toBeVisible()
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Alone')
  await page.getByRole('button', { name: 'Create the project' }).click()

  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click()
  await page.getByLabel('Repository').selectOption('ada/app')
  await page.getByRole('button', { name: 'Link', exact: true }).click()
  await expect(page.getByText('Synchronized now')).toBeVisible()
  github.failure = { matches: /^GET/, answer: { status: 401 } }
  await page.getByRole('button', { name: 'Synchronize' }).click()
  await expect(page.getByText('Not up to date. The token is wrong')).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Unlink' }).click()
  await expect(page.getByRole('button', { name: 'Synchronize' })).toBeHidden()
  github.failure = undefined
  await page.getByRole('main').getByRole('link', { name: 'List' }).click()
  await expect(page.getByRole('link', { name: 'ALON-1 Sign in' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Synchronize' })).toBeHidden()

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Disconnect' }).click()
  await expectAccessible(page)
  await page.getByRole('alertdialog').getByRole('button', { name: 'Disconnect' }).click()
  await expect(page.getByText('Connected as ada')).toBeHidden()
})
