import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
import { asker, clean, read, timeOf } from '#app/platforms/services/ask-platform'
import type { Issue, IssueChanges, PlatformClient, Repository } from '#app/platforms/types'
import { Refusal } from '#app/shared/exceptions/refusal'
import { tidyLabels } from '#app/tasks/services/tidy-labels'

/** The ones used last: nobody looks for the 501st in a list. */
const PROJECTS_PAGES = 5

const personOutput = vine.create({ username: vine.string() })
const projectShape = {
  id: vine.number(),
  path_with_namespace: vine.string(),
  web_url: vine.string(),
  description: vine.string().nullable().optional(),
  visibility: vine.string().optional(),
}
const projectOutput = vine.create(projectShape)
const projectsOutput = vine.create(vine.array(vine.object(projectShape)))
const issueShape = {
  /** Its number in the project. `id` is the one in the whole server. */
  iid: vine.number(),
  web_url: vine.string(),
  title: vine.string(),
  description: vine.string().nullable().optional(),
  labels: vine.array(vine.string()),
  state: vine.enum(['opened', 'closed'] as const),
}
const issueOutput = vine.create(issueShape)
const issuesOutput = vine.create(vine.array(vine.object(issueShape)))

/** https://docs.gitlab.com/api/rest/ */
export function connectToGitlab(
  server: string,
  token: string,
  signal?: AbortSignal,
): PlatformClient {
  const api = `${server}/api/v4`
  const ask = asker({
    signal,
    headers: { authorization: `Bearer ${token}` },
    // Projects are found by their id, which never moves: another address would be a trap.
    redirect: 'error',
  })

  /** By number rather than with the links of GitLab: behind a proxy, they may be wrong. */
  async function* pages(path: string, search: Record<string, string>): AsyncGenerator<Response> {
    let page = '1'
    while (page !== '') {
      const query = new URLSearchParams({ ...search, per_page: '100', page })
      const response = await ask(`${api}${path}?${query}`)
      yield response
      page = response.headers.get('x-next-page') ?? ''
    }
  }

  return {
    async login() {
      return (await read(await ask(`${api}/user`), personOutput)).username
    },

    async repositories() {
      const found: Repository[] = []
      let pagesRead = 0
      for await (const page of pages('/projects', {
        membership: 'true',
        archived: 'false',
        with_issues_enabled: 'true',
        order_by: 'last_activity_at',
      })) {
        found.push(...(await read(page, projectsOutput)).map(toRepository))
        if (++pagesRead === PROJECTS_PAGES) break
      }
      return found
    },

    async repository({ id }) {
      const response = await ask(`${api}/projects/${id}`)
      const readAt = timeOf(response)
      return { repository: toRepository(await read(response, projectOutput)), readAt }
    },

    async *issues({ id }, since) {
      // By creation, as for GitHub: an issue that changes meanwhile stays where it is.
      for await (const page of pages(`/projects/${id}/issues`, {
        state: 'all',
        scope: 'all',
        order_by: 'created_at',
        sort: 'asc',
        ...(since && { updated_after: since.toISOString() }),
      })) {
        yield (await read(page, issuesOutput)).map(toIssue)
      }
    },

    async createIssue({ id }, { title, description, labels }) {
      const body = { title, description: description ?? '', labels: labels.join(',') }
      const response = await ask(`${api}/projects/${id}/issues`, 'POST', body)
      return toIssue(await read(response, issueOutput))
    },

    async updateIssue({ id }, number, changes) {
      try {
        const address = `${api}/projects/${id}/issues/${number}`
        return toIssue(await read(await ask(address, 'PUT', toBody(changes)), issueOutput))
      } catch (error) {
        // The project was there a moment ago: only its issue is missing.
        if (error instanceof Refusal && error.reason === 'repository_missing') {
          throw new Refusal('issue_gone', 'This was deleted from GitLab')
        }
        throw error
      }
    },
  }
}

function toRepository(one: Infer<typeof projectOutput>): Repository {
  return {
    id: String(one.id),
    name: one.path_with_namespace,
    url: one.web_url,
    description: one.description || null,
    private: one.visibility !== 'public',
  }
}

function toIssue(one: Infer<typeof issueOutput>): Issue {
  return {
    number: one.iid,
    url: one.web_url,
    title: clean(one.title),
    description: clean(one.description ?? '') || null,
    labels: tidyLabels(one.labels),
    open: one.state === 'opened',
    dropped: false,
  }
}

function toBody({ title, description, labels, open }: IssueChanges) {
  return {
    title,
    // GitLab creates the ones it does not know.
    labels: labels?.join(','),
    ...(description !== undefined && { description: description ?? '' }),
    ...(open !== undefined && { state_event: open ? 'reopen' : 'close' }),
  }
}
