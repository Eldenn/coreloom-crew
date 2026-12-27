import { randomUUID } from 'node:crypto'
import { type FakeLogto, startFakeLogto } from '@coreloom-auth/adonis/testing'
import { FakeGithub } from '@coreloom-crew/api/github-stand-in'
import { FakeGitlab } from '@coreloom-crew/api/gitlab-stand-in'
import { test as base, expect, type Page } from '@playwright/test'
import { run, stop, untilReady } from './server'

export { expect }

type Person = { sub: string; name: string; email: string }

/** One Crew and one stand-in for Coreloom Auth for each worker, and someone new for each test. */
export const test = base.extend<
  { person: Person },
  { logto: FakeLogto; github: FakeGithub; gitlab: FakeGitlab; crewUrl: string }
>({
  logto: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads what a fixture needs there.
    async ({}, use) => {
      const logto = await startFakeLogto()
      await use(logto)
      await logto.close()
    },
    { scope: 'worker' },
  ],
  github: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads what a fixture needs there.
    async ({}, use) => {
      const github = await new FakeGithub().start()
      await use(github)
      await github.close()
    },
    { scope: 'worker' },
  ],
  gitlab: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads what a fixture needs there.
    async ({}, use) => {
      const gitlab = await new FakeGitlab().start()
      await use(gitlab)
      await gitlab.close()
    },
    { scope: 'worker' },
  ],
  crewUrl: [
    async ({ logto, github }, use, worker) => {
      const PORT = String(43_400 + worker.parallelIndex)
      const url = `http://localhost:${PORT}`
      const server = run(['bin/server.js'], {
        PORT,
        APP_URL: url,
        OIDC_ISSUER: logto.issuer,
        OIDC_CLIENT_ID: logto.clientId,
        OIDC_CLIENT_SECRET: logto.clientSecret,
        GITHUB_API_URL: github.url,
      })
      await untilReady(`${url}/api/health`, server)
      await use(url)
      await stop(server)
    },
    { scope: 'worker' },
  ],
  baseURL: ({ crewUrl }, use) => use(crewUrl),
  person: [
    async ({ logto }, use) => {
      const sub = randomUUID()
      const person = { sub, name: 'Ada Lovelace', email: `${sub}@coreloom.test` }
      logto.person = { ...person, email_verified: true }
      await use(person)
    },
    { auto: true },
  ],
})

export async function signIn(page: Page, path = '/'): Promise<void> {
  await page.goto(path)
  await page.getByRole('link', { name: 'Continue with your Coreloom account' }).click()
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible()
}

export async function createProject(page: Page): Promise<void> {
  await page.goto('/projects?new=true')
  await page.getByLabel('Name').fill('Coreloom Crew')
  await page.getByLabel('Prefix').fill('CREW')
  await page.getByRole('button', { name: 'Create the project' }).click()
  await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible()
}

export async function createTask(page: Page, title: string, description = ''): Promise<void> {
  await page.getByRole('link', { name: 'New task' }).click()
  await page.getByLabel('Title').fill(title)
  await page.getByLabel('Description').fill(description)
  await page.getByRole('button', { name: 'Create the task' }).click()
  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
}
