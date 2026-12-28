import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

test('creates a project, changes it, then deletes it', async ({ page, isMobile }) => {
  await signIn(page)
  await page.getByRole('link', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog', { name: 'New project' })
  await dialog.getByRole('button', { name: 'Create the project' }).click()
  await expect(dialog.getByText('Give it a name.')).toBeVisible()
  await expect(dialog.getByLabel('Name')).toBeFocused()

  await dialog.getByLabel('Name').fill('Coreloom Crew')
  await expect(dialog.getByLabel('Prefix')).toHaveValue('CC')
  await dialog.getByLabel('Prefix').fill('crew')
  await dialog.getByLabel('Description').fill('Tasks for people.')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Create the project' }).click()

  await expect(page.getByRole('heading', { name: 'Coreloom Crew CREW', level: 1 })).toBeVisible()
  await expect(page).toHaveTitle('Coreloom Crew · Projects · Coreloom Crew')
  await expectAccessible(page)

  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click()
  await page.getByLabel('Name').fill('Crew')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Crew CREW', level: 1 })).toBeVisible()
  await expectAccessible(page)
  await page.reload()
  await expect(page.getByLabel('Name')).toHaveValue('Crew')
  if (!isMobile) await expect(page.getByRole('link', { name: 'CREW · Crew' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete the project' }).click()
  const confirm = page.getByRole('alertdialog', { name: 'Delete Crew?' })
  const remove = confirm.getByRole('button', { name: 'Delete the project' })
  await expect(remove).toBeDisabled()
  await confirm.getByRole('textbox').fill('Crew')
  await expectAccessible(page)
  await remove.click()
  await expect(page.getByRole('heading', { name: 'No projects yet' })).toBeVisible()
})

test('refuses a prefix that is taken, and keeps what was typed', async ({ page }) => {
  await signIn(page)
  for (const name of ['First', 'Second']) {
    await page.goto('/projects?new=true')
    await page.getByLabel('Name').fill(name)
    await page.getByLabel('Prefix').fill('SAME')
    await page.getByRole('button', { name: 'Create the project' }).click()
    if (name === 'First')
      await expect(page.getByRole('heading', { name: 'First SAME' })).toBeVisible()
  }
  await expect(page.getByText('Another of your projects has this prefix.')).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('Second')
  await page.getByLabel('Prefix').fill('OTHER')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(page.getByRole('heading', { name: 'Second OTHER' })).toBeVisible()

  await page.goto('/projects')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['First', 'Second'])
  await expectAccessible(page)
})

test('says when a project does not exist, and when the session has ended', async ({ page }) => {
  await signIn(page)
  await page.goto('/projects/999999999')
  await expect(page.getByRole('heading', { name: 'Project not found' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'See your projects' }).click()
  await page.getByRole('link', { name: 'New project' }).click()
  await page.getByLabel('Name').fill('Late')
  // Every answer renews the cookie: one still on its way would bring it back.
  await page.waitForLoadState('networkidle')
  await page.context().clearCookies()
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(
    page.getByRole('link', { name: 'Continue with your Coreloom account' }),
  ).toBeVisible()
})
