import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
import { asker, clean, read, timeOf } from '#app/platforms/services/ask-platform'
import type { Issue, IssueChanges, PlatformClient, Repository } from '#app/platforms/types'
import { Refusal } from '#app/shared/exceptions/refusal'
import { tidyLabels } from '#app/tasks/services/tidy-labels'

const API_VERSION = '2026-03-10'
/** The ones pushed to last: nobody looks for the 501st in a list. */
const REPOSITORIES_PAGES = 5

const personOutput = vine.create({ login: vine.string() })
const repositoryShape = {
  id: vine.number(),
  full_name: vine.string(),
  html_url: vine.string(),
  description: vine.string().nullable(),
  private: vine.boolean(),
  has_issues: vine.boolean(),
  archived: vine.boolean(),
}
const repositoryOutput = vine.create(repositoryShape)
const repositoriesOutput = vine.create(vine.array(vine.object(repositoryShape)))
const issueShape = {
  number: vine.number(),
  html_url: vine.string(),
  title: vine.string(),
  body: vine.string().nullable().optional(),
  labels: vine.array(vine.object({ name: vine.string() })),
  state: vine.enum(['open', 'closed'] as const),
  state_reason: vine.string().nullable().optional(),
  /** GitHub also lists pull requests as issues. */
  pull_request: vine.any().optional(),
}
const issueOutput = vine.create(issueShape)
const issuesOutput = vine.create(vine.array(vine.object(issueShape)))

/** https://docs.github.com/rest */
export function connectToGithub(
  apiUrl: string,
  token: string,
  signal?: AbortSignal,
): PlatformClient {
  const ask = asker({
    signal,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': API_VERSION,
    },
  })

  async function* pages(address: string): AsyncGenerator<Response> {
    let next: string | undefined = address
    while (next !== undefined) {
      const response = await ask(next)
      yield response
      next = nextPage(response)
      // It would send the token there.
      if (next !== undefined && !next.startsWith(`${apiUrl}/`)) {
        throw new Refusal('platform_failed', 'GitHub gave the address of another site')
      }
    }
  }

  return {
    async login() {
      return (await read(await ask(`${apiUrl}/user`), personOutput)).login
    },

    async repositories() {
      const found: Repository[] = []
      let pagesRead = 0
      for await (const page of pages(`${apiUrl}/user/repos?per_page=100&sort=pushed`)) {
        const list = await read(page, repositoriesOutput)
        found.push(...list.filter((one) => one.has_issues && !one.archived).map(toRepository))
        if (++pagesRead === REPOSITORIES_PAGES) break
      }
      return found
    },

    async repository({ name }) {
      const response = await ask(`${apiUrl}/repos/${name}`)
      const readAt = timeOf(response)
      return { repository: toRepository(await read(response, repositoryOutput)), readAt }
    },

    async *issues({ name }, since) {
      // By creation, which never changes: an issue that changes meanwhile does not move to a page
      // that was already read.
      const search = new URLSearchParams({
        state: 'all',
        sort: 'created',
        direction: 'asc',
        per_page: '100',
        ...(since && { since: since.toISOString() }),
      })
      for await (const page of pages(`${apiUrl}/repos/${name}/issues?${search}`)) {
        const list = await read(page, issuesOutput)
        yield list.filter((one) => !one.pull_request).map(toIssue)
      }
    },

    async createIssue({ name }, { title, description, labels }) {
      const body = { title, body: description ?? '', labels }
      const response = await ask(`${apiUrl}/repos/${name}/issues`, 'POST', body)
      return toIssue(await read(response, issueOutput))
    },

    async updateIssue({ name }, number, changes) {
      const address = `${apiUrl}/repos/${name}/issues/${number}`
      const response = await ask(address, 'PATCH', toBody(changes))
      return toIssue(await read(response, issueOutput))
    },
  }
}

function toRepository(one: Infer<typeof repositoryOutput>): Repository {
  return {
    id: String(one.id),
    name: one.full_name,
    url: one.html_url,
    description: one.description,
    private: one.private,
  }
}

function toIssue(one: Infer<typeof issueOutput>): Issue {
  return {
    number: one.number,
    url: one.html_url,
    title: clean(one.title),
    description: clean(one.body ?? '') || null,
    labels: tidyLabels(one.labels.map(({ name }) => name)),
    open: one.state === 'open',
    dropped: one.state_reason === 'not_planned' || one.state_reason === 'duplicate',
  }
}

function toBody({ title, description, labels, open, dropped }: IssueChanges) {
  return {
    title,
    // GitHub creates the ones it does not know.
    labels,
    ...(description !== undefined && { body: description ?? '' }),
    ...(open === true && { state: 'open' }),
    ...(open === false && {
      state: 'closed',
      state_reason: dropped ? 'not_planned' : 'completed',
    }),
  }
}

/** https://docs.github.com/rest/using-the-rest-api/using-pagination-in-the-rest-api */
function nextPage({ headers }: Response): string | undefined {
  return headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1]
}
