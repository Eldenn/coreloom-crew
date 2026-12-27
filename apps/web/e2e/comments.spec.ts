import { expectAccessible } from './accessible'
import { createProject, createTask, expect, signIn, test } from './crew'

test('comments a task', async ({ page }) => {
  await signIn(page)
  await createProject(page)
  await createTask(page, 'Sign in', '# Why\n\nOne **account**\nfor all: `pnpm dev`.')
  await expect(page.getByRole('heading', { name: 'Why' })).toBeVisible()
  await expect(page.getByText('No comments yet.')).toBeVisible()
  const box = page.getByLabel('Write a comment…')
  await box.fill('   ')
  await page.getByRole('button', { name: 'Comment', exact: true }).click()
  await box.fill(
    [
      'See [the docs](https://example.com) and <b onclick="alert(1)">this</b>.',
      '![A plan](https://example.com/plan.png) [no](javascript:alert(1))',
      '```sh\npnpm test\n```',
      '| A | B |\n| - | - |\n| 1 | 2 |',
      '- [x] Done',
    ].join('\n\n'),
  )
  await box.press('Control+Enter')
  const comment = page.getByRole('article', { name: 'Ada Lovelace' })
  await expect(comment).toHaveCount(1)
  await expect(box).toHaveValue('')
  await expect(box).toBeFocused()
  await expect(comment.getByRole('link', { name: 'the docs' })).toHaveAttribute('target', '_blank')
  // Never loaded: its site would know who reads it.
  await expect(comment.getByRole('link', { name: 'A plan' })).toBeVisible()
  await expect(comment.locator('img, b')).toHaveCount(0)
  await expect(comment.locator('[href^="javascript"]')).toHaveCount(0)
  await expect(comment.getByRole('table')).toBeVisible()
  await expectAccessible(page)

  await comment.getByRole('button', { name: 'Edit the comment' }).click()
  const form = comment.getByLabel('Edit the comment')
  await expect(form).toBeFocused()
  await form.fill('Shorter')
  await expectAccessible(page)
  await comment.getByRole('button', { name: 'Save' }).click()
  await expect(comment.getByText('Shorter')).toBeVisible()
  await expect(comment.getByText('edited')).toBeVisible()
  await expect(comment.getByRole('button', { name: 'Edit the comment' })).toBeFocused()

  await comment.getByRole('button', { name: 'Delete the comment' }).click()
  await expectAccessible(page)
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No comments yet.')).toBeVisible()
})

test('shares its comments with GitHub', async ({ page, github }) => {
  github.reset()
  github.addRepository('ada/app')
  github.open('ada/app', { title: 'Sign in' })
  for (let count = 1; count <= 52; count++) github.comment('ada/app', 1, `Number ${count}.`)
  await signIn(page)
  await page.goto('/settings')
  await page.getByLabel('Access token').first().fill(github.token)
  await page.getByRole('button', { name: 'Connect' }).first().click()
  await expect(page.getByText('Connected as ada')).toBeVisible()
  await page.goto('/projects?new=true')
  await page.getByLabel('Begin from a repository').selectOption('ada/app')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await page.getByRole('main').getByRole('link', { name: 'List' }).click()
  await page.getByRole('link', { name: 'APP-1 Sign in' }).click()

  await expect(page.getByText('Number 52.')).toBeVisible()
  await expect(page.getByText('Number 2.', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Show 2 earlier comments' }).click()
  await expect(page.getByText('Number 2.', { exact: true })).toBeVisible()
  const hers = page.getByRole('article', { name: 'grace' })
  await expect(hers).toHaveCount(52)
  await expect(hers.getByRole('button', { name: 'Edit the comment' })).toHaveCount(0)
  await expect(hers.first().getByRole('link', { name: 'See it on GitHub' })).toHaveAttribute(
    'href',
    /issuecomment/,
  )

  await expect(page.getByText('It also goes to GitHub.')).toBeVisible()
  await page.getByLabel('Write a comment…').fill('From Crew')
  await page.getByRole('button', { name: 'Comment', exact: true }).click()
  const { comments } = github.repositories.get('ada/app') ?? { comments: [] }
  await expect.poll(() => comments.at(-1)?.body).toBe('From Crew')
  const mine = page.getByRole('article', { name: 'Ada Lovelace' })
  await page.reload()
  await mine.getByRole('button', { name: 'Delete the comment' }).click()
  await expect(page.getByText('It is deleted from GitHub too.')).toBeVisible()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(mine).toHaveCount(0)
  await expect.poll(() => comments.length).toBe(52)
})
