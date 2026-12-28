import vine from '@vinejs/vine'
import type { Infer } from '@vinejs/vine/types'
import { asker, clean, editedAt, orNull, read, timeOf } from '#app/platforms/services/ask-platform'
import type { Comment, Issue, IssueChanges, PlatformClient, Repository } from '#app/platforms/types'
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
  user_notes_count: vine.number(),
}
const issueOutput = vine.create(issueShape)
const issuesOutput = vine.create(vine.array(vine.object(issueShape)))
const noteShape = {
  id: vine.number(),
  body: vine.string(),
  author: vine.object({ username: vine.string() }),
  created_at: vine.string(),
  updated_at: vine.string(),
  /** Written by GitLab itself, such as "changed the description". */
  system: vine.boolean(),
}
const noteOutput = vine.create(noteShape)
const notesOutput = vine.create(vine.array(vine.object(noteShape)))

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

  const issueAt = (id: string, number: number) => `/projects/${id}/issues/${number}`

  async function* notes(id: string, issue: number, project: string): AsyncGenerator<Comment[]> {
    const order = { sort: 'asc', order_by: 'created_at' }
    for await (const page of pages(`${issueAt(id, issue)}/notes`, order)) {
      const list = await read(page, notesOutput)
      yield list.filter((one) => !one.system).map((one) => toComment(one, issue, project))
    }
  }

  /** The project was there a moment ago: only its issue is missing. */
  async function inIssue<Answer>(asked: Promise<Answer>): Promise<Answer> {
    const answer = await orNull(asked)
    if (answer === null) throw new Refusal('issue_gone', 'This was deleted from GitLab')
    return answer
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
      const address = `${api}${issueAt(id, number)}`
      const response = await inIssue(ask(address, 'PUT', toBody(changes)))
      return toIssue(await read(response, issueOutput))
    },

    // GitLab has no list of all the comments of a project. Writing one changes its issue.
    async *comments({ id, name }, _since, changed) {
      for (const issue of changed) {
        if (issue.comments > 0) yield* notes(id, issue.number, `${server}/${name}`)
      }
    },

    async issueComments({ id, name }, issue) {
      const found: Comment[] = []
      for await (const page of notes(id, issue, `${server}/${name}`)) found.push(...page)
      return found
    },

    async createComment({ id, name }, issue, text) {
      const address = `${api}${issueAt(id, issue)}/notes`
      const response = await inIssue(ask(address, 'POST', { body: text }))
      return toComment(await read(response, noteOutput), issue, `${server}/${name}`)
    },

    async updateComment({ id, name }, { issue, id: note }, text) {
      const address = `${api}${issueAt(id, issue)}/notes/${note}`
      const response = await orNull(ask(address, 'PUT', { body: text }))
      return response && toComment(await read(response, noteOutput), issue, `${server}/${name}`)
    },

    async deleteComment({ id }, { issue, id: note }) {
      await orNull(ask(`${api}${issueAt(id, issue)}/notes/${note}`, 'DELETE'))
    },
  }
}

function toComment(one: Infer<typeof noteOutput>, issue: number, project: string): Comment {
  return {
    id: String(one.id),
    issue,
    url: `${project}/-/issues/${issue}#note_${one.id}`,
    author: one.author.username,
    text: clean(one.body),
    createdAt: new Date(one.created_at),
    editedAt: editedAt(one.created_at, one.updated_at),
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
    comments: one.user_notes_count,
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
