import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

test('waits for other tasks, and links to other pages', async ({ page }) => {
  await signIn(page)
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Coreloom Crew')
  await page.getByLabel('Prefix').fill('CREW')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
  const project = page.url()
  for (const title of ['Sign in', 'Board']) {
    await page.goto(`${project}?new=true`)
    await page.getByLabel('Title').fill(title)
    await page.getByRole('button', { name: 'Create the task' }).click()
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  }

  await page.getByRole('button', { name: 'Add a dependency' }).click()
  const picker = page.getByRole('dialog', { name: 'Add a dependency' })
  // Not the task itself.
  await expect(picker.getByRole('option')).toHaveText([/CREW-1/])
  await picker.getByRole('combobox').fill('nothing')
  await expect(picker.getByText('0 tasks')).toBeVisible()
  await picker.getByRole('combobox').fill('sign')
  await expect(picker.getByRole('option')).toHaveText([/CREW-1/])
  await expectAccessible(page)
  await page.keyboard.press('Enter')
  const before = page.getByRole('list', { name: 'Finish first' })
  await expect(before.getByRole('listitem')).toHaveText([/CREW-1.*Sign in.*Draft/])
  await expect(page.getByText('It waits for other tasks.')).toBeVisible()
  await page.getByLabel('State').selectOption('In progress')
  await expect(page.getByText('Other tasks must be finished before this one')).toBeVisible()
  await expectAccessible(page)

  await page.getByLabel('Address, such as').fill('javascript:alert(1)')
  await page.getByRole('button', { name: 'Add the link' }).click()
  await expect(page.getByText('Write a whole address')).toBeVisible()
  await expectAccessible(page)
  await page.getByLabel('Address, such as').fill('https://example.com/plan')
  await page.getByLabel('Name (optional)').fill('The plan')
  await page.getByRole('button', { name: 'Add the link' }).click()
  await expect(page.getByRole('link', { name: 'The plan' })).toHaveAttribute(
    'href',
    'https://example.com/plan',
  )
  await expect(page.getByLabel('Address, such as')).toHaveValue('')

  await page.goto(project)
  await expect(page.getByRole('button', { name: /^Board/ })).toContainText('Blocked')
  await page.goto('/projects')
  await expect(page.getByText('2 open tasks')).toBeVisible()
  await expect(page.getByText('1 blocked')).toBeVisible()
  await expectAccessible(page)

  // From the other side: the loop is refused, and finishing it frees the first one.
  await page.goto(`${project}/list?state=blocked`)
  await page.getByRole('link', { name: 'CREW-2 Board' }).click()
  await before.getByRole('link', { name: 'CREW-1 Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Waiting for this one' })).toContainText('Board')
  await page.getByRole('button', { name: 'Add a dependency' }).click()
  await picker.getByRole('option', { name: /Board/ }).click()
  await expect(page.getByText('These tasks would wait for each other.')).toBeVisible()
  await page.getByLabel('State').selectOption('Done')
  await expect(page.getByLabel('State')).toHaveValue('done')
  await page.getByRole('link', { name: 'CREW-2 Board' }).click()
  await expect(page.getByText('It waits for other tasks.')).toBeHidden()
  await page.getByRole('button', { name: 'No longer wait for “Sign in”' }).click()
  await expect(page.getByText('It waits for no other task.')).toBeVisible()
  await page.getByRole('button', { name: 'Remove the link “The plan”' }).click()
  await expect(page.getByRole('link', { name: 'The plan' })).toBeHidden()
})
