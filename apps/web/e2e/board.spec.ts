import type { Page } from '@playwright/test'
import { expectAccessible } from './accessible'
import { expect, signIn, test } from './crew'

async function projectWith(page: Page, titles: string[]): Promise<string> {
  await signIn(page)
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Coreloom Crew')
  await page.getByLabel('Prefix').fill('CREW')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
  const board = page.url()
  for (const title of titles) {
    // As the page does, without its forms: tasks.spec.ts goes through them.
    const { status } = await page.evaluate(
      async ([path, name]) =>
        fetch(`/api${path}/tasks`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ title: name }),
        }).then((answer) => ({ status: answer.status })),
      [new URL(board).pathname, title] as const,
    )
    expect(status).toBe(201)
  }
  await page.reload()
  return board
}

const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const titles = (page: Page, name: string) =>
  column(page, name).getByRole('button', { name: /^(One|Two|Three|Four)/ })

/** The board only listens to the arrows a moment after it has picked up a card. */
async function pressUntil(page: Page, key: string, announced: string): Promise<void> {
  await expect(async () => {
    await page.keyboard.press(key)
    await expect(page.getByText(announced)).toBeAttached({ timeout: 500 })
  }).toPass()
}

/** The board shows a move before it is saved: a page that reloads too soon would take it back. */
const saved = (page: Page) =>
  page.waitForResponse((answer) => answer.url().endsWith('/move') && answer.ok())

test('moves tasks between the columns, and keeps their order', async ({ page }) => {
  await projectWith(page, ['One', 'Two', 'Three'])
  await expect(titles(page, 'Draft')).toHaveText([/^One/, /^Two/, /^Three/])
  await expectAccessible(page)
  await expect(page.getByRole('link', { name: 'New task' })).toBeInViewport({ ratio: 1 })

  // With the menu, which also works on a phone.
  await page.getByRole('button', { name: 'Actions for Two' }).click()
  const first = saved(page)
  await page.getByRole('menuitem', { name: 'In progress' }).click()
  await first
  await expect(titles(page, 'In progress')).toHaveText([/^Two/])
  await expect(page.getByRole('button', { name: 'Actions for Two' })).toBeFocused()

  // With the keyboard: One goes below Three.
  await page.getByRole('button', { name: 'Move One' }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByText('One is over Draft, position 1.')).toBeAttached()
  await pressUntil(page, 'ArrowDown', 'One is over Draft, position 2.')
  const second = saved(page)
  await page.keyboard.press('Space')
  await expect(titles(page, 'Draft')).toHaveText([/^Three/, /^One/])
  await second

  await page.reload()
  await expect(titles(page, 'Draft')).toHaveText([/^Three/, /^One/])
  await expect(titles(page, 'In progress')).toHaveText([/^Two/])
})

test('drags a task with the mouse', async ({ page, isMobile }) => {
  test.skip(isMobile, 'There is no mouse on a phone.')
  await projectWith(page, ['One', 'Two'])
  const handle = page.getByRole('button', { name: 'Move One' })
  await handle.hover()
  await page.mouse.down()
  const target = await column(page, 'In progress').boundingBox()
  if (!target) throw new Error('No column')
  await page.mouse.move(target.x + 100, target.y + 60, { steps: 12 })
  await page.mouse.up()
  await expect(titles(page, 'In progress')).toHaveText([/^One/])
  await expect(titles(page, 'Draft')).toHaveText([/^Two/])
})

test('puts back a task that cannot move, and says why', async ({ page }) => {
  await projectWith(page, ['One'])
  await page.getByRole('button', { name: 'Actions for One' }).click()
  await page.getByRole('menuitem', { name: 'Ready' }).click()
  await expect(
    page.getByText('CREW-1: A ready task needs at least one acceptance criterion.'),
  ).toBeVisible()
  await expect(titles(page, 'Draft')).toHaveText([/^One/])
  await expect(titles(page, 'Ready')).toHaveCount(0)
  await expectAccessible(page)
})

test('opens a task beside the board', async ({ page }) => {
  const board = await projectWith(page, ['One'])
  await titles(page, 'Draft').click()
  const sheet = page.getByRole('dialog', { name: 'CREW-1 One' })
  await expect(sheet).toBeVisible()
  await expect(page).toHaveURL(`${board}?task=1`)
  await expectAccessible(page)
  await sheet.getByLabel('New criterion').fill('It works')
  await sheet.getByLabel('New criterion').press('Enter')
  await sheet.getByLabel('State').selectOption('Ready')
  await expect(sheet.getByLabel('State')).toHaveValue('ready')
  await page.goBack()
  await expect(sheet).toBeHidden()
  await expect(titles(page, 'Ready')).toHaveText([/0\/1/])

  await page.goto(`${board}?task=1`)
  await sheet.getByRole('link', { name: 'Open its page' }).click()
  await expect(page.getByRole('heading', { name: 'CREW-1 One', level: 1 })).toBeVisible()
  await page.goto(`${board}?task=99`)
  await expect(page.getByText('Task not found')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(board)

  await page.goto(`${board}?task=1`)
  await sheet.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete the task' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
})

test('shows the last tasks that are done, and says where the others are', async ({
  page,
  github,
}) => {
  github.reset()
  github.addRepository('ada/app')
  for (let number = 1; number <= 23; number++) {
    github.open('ada/app', { title: `Done ${number}.`, state: 'closed', state_reason: 'completed' })
  }
  await signIn(page)
  await page.goto('/settings')
  await page.getByLabel('Access token').first().fill(github.token)
  await page.getByRole('button', { name: 'Connect' }).first().click()
  await expect(page.getByText('Connected as ada')).toBeVisible()
  await page.goto('/projects?new=true')
  await page.getByLabel('Begin from a repository').selectOption('ada/app')
  await page.getByRole('button', { name: 'Create the project' }).click()
  const last = column(page, 'Done').getByRole('listitem')
  await expect(last).toHaveCount(20)
  await expect(last.first()).toContainText('Done 4.')

  // To the top of what is shown, not of what is hidden.
  await page.getByRole('button', { name: 'Move Done 5.' }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByText('Done 5. is over Done, position 2.')).toBeAttached()
  await pressUntil(page, 'ArrowUp', 'Done 5. is over Done, position 1.')
  const move = saved(page)
  await page.keyboard.press('Space')
  await expect(last.first()).toContainText('Done 5.')
  await move
  await page.reload()
  await expect(last.first()).toContainText('Done 5.')
  await page.getByRole('link', { name: '3 more in the list' }).click()
  await expect(page.getByRole('heading', { name: '23 tasks' })).toBeVisible()
})
