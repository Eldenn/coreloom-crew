import type { Page } from '@playwright/test'
import { expectAccessible } from './accessible'
import { createProject, createTask, expect, signIn, test } from './crew'

async function addCriterion(page: Page, text: string): Promise<void> {
  await page.getByLabel('New criterion').fill(text)
  await page.getByLabel('New criterion').press('Enter')
  await expect(page.getByRole('checkbox', { name: text })).toBeVisible()
  await expect(page.getByLabel('New criterion')).toHaveValue('')
  await expect(page.getByLabel('New criterion')).toBeFocused()
}

test('takes a task from a draft to done', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  await expectAccessible(page)
  await page.getByRole('link', { name: 'New task' }).click()
  await page.getByRole('button', { name: 'Create the task' }).click()
  await expect(page.getByText('Give it a title.')).toBeVisible()
  await expectAccessible(page)
  await page.keyboard.press('Escape')

  await createTask(page, 'Sign in', 'With Coreloom Auth.\nNothing else.')
  await expect(page).toHaveTitle('CREW-1 · Coreloom Crew · Projects · Coreloom Crew')
  const state = page.getByLabel('State')
  await expect(state).toHaveValue('draft')
  await state.selectOption('Ready')
  await expect(
    page.getByText('A ready task needs at least one acceptance criterion.'),
  ).toBeVisible()
  await expect(state).toHaveValue('draft')

  await addCriterion(page, 'It works')
  await addCriterion(page, 'It is tested')
  await page.getByRole('button', { name: 'Edit “It is tested”' }).click()
  await page.getByLabel('Edit “It is tested”').fill('It has tests')
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: 'Edit “It has tests”' })).toBeFocused()
  await addCriterion(page, 'It is fast')
  await page.getByRole('button', { name: 'Remove “It is fast”' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(2)

  await state.selectOption('Ready')
  await expect(state).toHaveValue('ready')
  await page.getByLabel('Priority').selectOption('Urgent')
  await expect(page.getByLabel('Priority')).toHaveValue('urgent')
  await page.getByRole('checkbox', { name: 'It works' }).click()
  await expect(page.getByRole('checkbox', { name: 'It works' })).toBeChecked()
  await state.selectOption('Done')
  await expect(page.getByText('All the acceptance criteria of a done task')).toBeVisible()
  await expectAccessible(page)

  await page.goBack()
  await page.getByRole('main').getByRole('link', { name: 'List' }).click()
  const row = page.getByRole('listitem').filter({ hasText: 'CREW-1' })
  await expect(row).toContainText('1/2')
  await expect(row).toContainText('Urgent')
  await expect(row).toContainText('Ready')
  await expectAccessible(page)
  await row.getByRole('link').click()

  await page.getByRole('checkbox', { name: 'It has tests' }).click()
  await expect(page.getByRole('checkbox', { name: 'It has tests' })).toBeChecked()
  await state.selectOption('Done')
  await expect(state).toHaveValue('done')
  await page.reload()
  await expect(state).toHaveValue('done')
  await page.goto(page.url().replace(/\/tasks\/1$/, '/list?state=closed'))
  await expect(page.getByRole('heading', { name: '1 task', exact: true })).toBeVisible()
})

test('keeps the changes made while another one is being saved', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  await createTask(page, 'Sign in')
  await addCriterion(page, 'It works')
  await addCriterion(page, 'It is tested')
  await page.route('**/criteria', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500))
    await route.continue()
  })
  await page.getByRole('checkbox', { name: 'It works' }).click()
  await page.getByRole('checkbox', { name: 'It is tested' }).click()
  await page.getByLabel('New criterion').fill('It is fast')
  await page.getByLabel('New criterion').press('Enter')
  await expect(page.getByRole('checkbox', { name: 'It is fast' })).toBeVisible()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2)
})

test('never replaces what changed elsewhere without a word', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  await createTask(page, 'Sign in')
  const elsewhere = await page.context().newPage()
  await elsewhere.goto(page.url())
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Title').fill('Sign in twice')
  await elsewhere.getByLabel('Priority').selectOption('Low')
  await expect(elsewhere.getByLabel('Priority')).toHaveValue('low')
  await addCriterion(elsewhere, 'It works')

  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('The task has changed elsewhere since you opened')).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Sign in twice')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in twice', level: 1 })).toBeVisible()
  await expect(page.getByLabel('Priority')).toHaveValue('low')
  await elsewhere.close()
})

test('deletes a task, and says when one does not exist', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  await createTask(page, 'Sign in')
  const address = page.url()
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog', { name: 'Delete CREW-1?' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Delete the task' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()

  await page.goto(address)
  await expect(page.getByRole('heading', { name: 'Task not found' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'See the tasks of the project' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
})

test('keeps the history of a task', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  await createTask(page, 'Sign in')
  const history = page.getByRole('list', { name: 'History' }).getByRole('listitem')
  await expect(history).toHaveText([/^Ada Lovelace created the task/])
  await addCriterion(page, 'It works')
  await page.getByRole('checkbox', { name: 'It works' }).click()
  await page.getByLabel('Priority').selectOption('High')
  await page.getByLabel('State').selectOption('Done')
  await expect(history).toHaveText([
    /^Ada Lovelace moved it from Draft to Done/,
    /^Ada Lovelace changed the priority from Normal to High/,
    /^Ada Lovelace checked “It works”/,
    /^Ada Lovelace added the criterion “It works”/,
    /^Ada Lovelace created the task/,
  ])
  for (const state of ['Draft', 'Done', 'Draft', 'Done', 'Draft', 'Canceled']) {
    await page.getByLabel('State').selectOption(state)
    await expect(history.first()).toContainText(`to ${state}`)
  }
  await expect(history).toHaveCount(10)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Show 1 older change' }).click()
  await expect(history).toHaveCount(11)
})
