import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

test('finds tasks, and keeps the search in the address', async ({ page }) => {
  await signIn(page)
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Coreloom Crew')
  await page.getByLabel('Prefix').fill('CREW')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
  const project = page.url()
  // As the page does, without its forms.
  await page.evaluate(async (path) => {
    for (let number = 1; number <= 60; number++) {
      const task = {
        title: number === 7 ? 'Sign in' : `Task ${number}`,
        priority: number === 60 ? 'urgent' : 'normal',
        labels: number % 2 === 0 ? ['web'] : [],
      }
      await fetch(`/api${path}/tasks`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(task),
      })
    }
  }, new URL(project).pathname)
  await page.goto(`${project}/list`)
  const rows = page.getByRole('region', { name: /^\d+ tasks?$/ }).getByRole('listitem')
  await expect(page.getByRole('heading', { name: '60 tasks' })).toBeVisible()
  await expect(rows).toHaveCount(50)
  await expect(rows.first()).toContainText('CREW-60')
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Next' }).click()
  await expect(page.getByText('Page 2 of 2')).toBeVisible()
  await expect(rows).toHaveCount(10)
  await page.reload()
  await expect(rows).toHaveCount(10)

  // A search begins again from the first page.
  await page.getByLabel('Search by text or number').fill('sign')
  await expect(rows).toHaveText([/Sign in/])
  await expect(page).toHaveURL(`${project}/list?search=sign`)
  await page.getByLabel('Search by text or number').fill('12')
  await expect(rows).toHaveText([/CREW-12/])
  await page.reload()
  await expect(page.getByLabel('Search by text or number')).toHaveValue('12')
  await expect(rows).toHaveText([/CREW-12/])

  await page.getByRole('button', { name: 'Clear the filters' }).click()
  await expect(page.getByLabel('Search by text or number')).toHaveValue('')
  await page.getByLabel('Labels').selectOption('web')
  await expect(page.getByRole('heading', { name: '30 tasks' })).toBeVisible()
  await page.getByLabel('Priority').selectOption('Urgent')
  await expect(rows).toHaveText([/CREW-60/])
  await page.getByLabel('State').selectOption('Closed tasks')
  await expect(page.getByRole('heading', { name: '0 tasks' })).toBeVisible()
  await expectAccessible(page)

  // Going back finds the search again.
  await page.goto(`${project}/list?label=web&sort=oldest`)
  await rows.first().getByRole('link', { name: 'CREW-2 Task 2' }).click()
  await expect(page.getByRole('heading', { name: 'CREW-2 Task 2' })).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Order')).toHaveValue('oldest')
  await expect(rows.first()).toContainText('CREW-2')
})

test('puts labels on a task', async ({ page }) => {
  await signIn(page)
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Coreloom Crew')
  await page.getByLabel('Prefix').fill('CREW')
  await page.getByRole('button', { name: 'Create the project' }).click()
  for (const title of ['One', 'Two']) {
    await page.getByRole('link', { name: 'New task' }).click()
    await page.getByLabel('Title').fill(title)
    await page.getByRole('button', { name: 'Create the task' }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
    if (title === 'One') {
      const labels = page.getByLabel('Labels', { exact: true })
      await labels.fill('web')
      await labels.press('Enter')
      await labels.fill('api')
      await labels.press('Enter')
      await expect(page.getByRole('button', { name: 'Remove web' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Remove api' })).toBeVisible()
      await expectAccessible(page)
      await page.goBack()
    }
  }
  // The ones of the project, in one press.
  await page.getByRole('button', { name: 'web', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove web' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'web', exact: true })).toBeHidden()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Remove web' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove api' })).toBeHidden()
  await page.goBack()
  await expect(page.getByRole('button', { name: /^One/ })).toContainText('api, web')
})
