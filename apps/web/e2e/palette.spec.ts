import { expectAccessible } from './accessible'
import { createProject, createTask, expect, signIn, test } from './crew'

test('goes anywhere from the keyboard', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  const project = page.url()
  await createTask(page, 'Sign in')

  // From another project, whose name does not say what to look for.
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Coreloom Hub')
  await page.getByLabel('Prefix').fill('HUB')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()

  const palette = page.getByRole('dialog', { name: 'Search or jump to…' })
  const typed = palette.getByRole('combobox')
  const options = palette.getByRole('option')
  await page.keyboard.press('ControlOrMeta+k')
  // The project on the screen comes first.
  await expect(options.first()).toHaveText('New task in HUB · Coreloom Hub')
  await expectAccessible(page)

  await typed.fill('crew-1')
  await expect(options.first()).toHaveText('CREW-1 Sign in')
  await expectAccessible(page)
  await typed.press('Enter')
  await expect(page.getByRole('heading', { name: 'CREW-1 Sign in', level: 1 })).toBeVisible()
  await expect(palette).toBeHidden()

  await page.keyboard.press('ControlOrMeta+k')
  await expect(typed).toHaveValue('')
  await typed.fill('new task crew')
  await expect(options.first()).toHaveText('New task in CREW · Coreloom Crew')
  await typed.press('Enter')
  await page.getByLabel('Title').fill('Sign out')
  await page.getByRole('button', { name: 'Create the task' }).click()
  await expect(page.getByRole('heading', { name: 'CREW-2 Sign out', level: 1 })).toBeVisible()

  await page.getByRole('button', { name: 'Search or jump to…' }).click()
  await typed.fill('nothing like this')
  await expect(palette.getByText('No results found.')).toBeVisible()
  await page.route('**/api/tasks?*', (route) => route.abort())
  await typed.fill('sign')
  await expect(palette.getByText('The search didn’t work. Try again.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()

  await page.keyboard.press('ControlOrMeta+k')
  await typed.fill('coreloom crew')
  await palette.getByRole('option', { name: 'CREW · Coreloom Crew', exact: true }).click()
  await expect(page).toHaveURL(project)
})
