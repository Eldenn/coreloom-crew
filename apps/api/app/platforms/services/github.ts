import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
import type { Issue, IssueChanges, PlatformClient, Repository } from '#app/platforms/types'
import { Refusal } from '#app/shared/exceptions/refusal'
import { HttpStatus } from '#app/shared/http/http-status'

const API_VERSION = '2026-03-10'
const TIMEOUT = 20_000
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
  async function ask(address: string, method = 'GET', body?: object): Promise<Response> {
    const timeout = AbortSignal.timeout(TIMEOUT)
    let response: Response
    try {
      response = await fetch(address, {
        method,
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${token}`,
          'user-agent': 'coreloom-crew',
          'x-github-api-version': API_VERSION,
        },
        body: body && JSON.stringify(body),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      })
    } catch (error) {
      if (signal?.aborted) throw error
      throw new Refusal('platform_unreachable', 'GitHub did not answer')
    }
    if (!response.ok) throw refusalFor(response)
    return response
  }

  async function* pages(address: string): AsyncGenerator<unknown> {
    let next: string | undefined = address
    while (next !== undefined) {
      const response = await ask(next)
      yield response.json()
      next = nextPage(response)
      // It would send the token there.
      if (next !== undefined && !next.startsWith(`${apiUrl}/`)) {
        throw new Refusal('platform_failed', 'GitHub gave the address of another site')
      }
    }
  }

  return {
    async login() {
      const response = await ask(`${apiUrl}/user`)
      return (await personOutput.validate(await response.json())).login
    },

    async repositories() {
      const found: Repository[] = []
      let read = 0
      for await (const page of pages(`${apiUrl}/user/repos?per_page=100&sort=pushed`)) {
        const list = await repositoriesOutput.validate(page)
        found.push(...list.filter((one) => one.has_issues && !one.archived).map(toRepository))
        if (++read === REPOSITORIES_PAGES) break
      }
      return found
    },

    async repository(name) {
      const response = await ask(`${apiUrl}/repos/${name}`)
      const date = Date.parse(response.headers.get('date') ?? '')
      return {
        repository: toRepository(await repositoryOutput.validate(await response.json())),
        readAt: Number.isNaN(date) ? new Date() : new Date(date),
      }
    },

    async *issues(repository, since) {
      // By creation, which never changes: an issue that changes meanwhile does not move to a page
      // that was already read.
      const search = new URLSearchParams({
        state: 'all',
        sort: 'created',
        direction: 'asc',
        per_page: '100',
        ...(since && { since: since.toISOString() }),
      })
      for await (const page of pages(`${apiUrl}/repos/${repository}/issues?${search}`)) {
        const list = await issuesOutput.validate(page)
        yield list.filter((one) => !one.pull_request).map(toIssue)
      }
    },

    async createIssue(repository, { title, description }) {
      const body = { title, body: description ?? '' }
      const response = await ask(`${apiUrl}/repos/${repository}/issues`, 'POST', body)
      return toIssue(await issueOutput.validate(await response.json()))
    },

    async updateIssue(repository, number, changes) {
      const address = `${apiUrl}/repos/${repository}/issues/${number}`
      const response = await ask(address, 'PATCH', toBody(changes))
      return toIssue(await issueOutput.validate(await response.json()))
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
    open: one.state === 'open',
    dropped: one.state_reason === 'not_planned' || one.state_reason === 'duplicate',
  }
}

/** As Crew keeps a text. PostgreSQL has no place for a null character. */
function clean(text: string): string {
  return text.replaceAll('\r\n', '\n').replaceAll('\0', '').trim()
}

function toBody({ title, description, open, dropped }: IssueChanges) {
  return {
    title,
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

function refusalFor({ status, headers }: Response): Refusal {
  if (status === HttpStatus.Unauthorized) {
    return new Refusal('token_refused', 'GitHub refused the token')
  }
  const limited = headers.get('x-ratelimit-remaining') === '0' || headers.has('retry-after')
  if (status === HttpStatus.TooManyRequests || (status === HttpStatus.Forbidden && limited)) {
    return new Refusal('platform_busy', 'GitHub asks to wait')
  }
  if (status === HttpStatus.Forbidden) {
    return new Refusal('token_forbidden', 'The token does not allow this')
  }
  if (status === HttpStatus.NotFound) {
    return new Refusal('repository_missing', 'GitHub does not find this, or hides it')
  }
  if (status === HttpStatus.Gone) {
    return new Refusal('issue_gone', 'This was deleted from GitHub')
  }
  return new Refusal('platform_failed', `GitHub answered ${status}`)
}
