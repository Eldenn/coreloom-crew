import { once } from 'node:events'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

type FakeIssue = {
  iid: number
  web_url: string
  title: string
  description: string | null
  labels: string[]
  state: 'opened' | 'closed'
  user_notes_count: number
  updated_at: string
}
type FakeNote = {
  id: number
  body: string
  author: { username: string }
  created_at: string
  updated_at: string
  system: boolean
}
type FakeProject = { id: number; path: string; issues: FakeIssue[] }
type Answer = { status: number; body?: unknown; headers?: Record<string, string> }

/** The part of GitLab that Crew uses, on a server of its own. */
export class FakeGitlab {
  url = ''
  token = 'glpat-ada'
  pageSize = 100
  readonly projects: FakeProject[] = []
  /** What Crew changed, such as `PUT /projects/1/issues/1`. */
  readonly writes: { request: string; body: unknown }[] = []
  /** Given instead of an answer to what matches. */
  failure: { matches: RegExp; answer: Answer } | undefined
  /** By issue. */
  readonly #notes = new Map<FakeIssue, FakeNote[]>()
  #lastNote = 0
  readonly #server = createServer((request, response) => void this.#answer(request, response))

  async start(): Promise<this> {
    this.#server.listen(0, 'localhost')
    await once(this.#server, 'listening')
    const address = this.#server.address()
    if (address === null || typeof address === 'string') throw new Error('No port')
    this.url = `http://localhost:${address.port}`
    return this
  }

  async close(): Promise<void> {
    this.#server.closeAllConnections()
    this.#server.close()
  }

  reset(): void {
    this.projects.length = 0
    this.writes.length = 0
    this.failure = undefined
    this.pageSize = 100
  }

  addProject(path: string): FakeProject {
    const project = { id: 40 + this.projects.length, path, issues: [] }
    this.projects.push(project)
    return project
  }

  /** Someone opens an issue on the site. */
  open({ path, issues }: FakeProject, issue: Partial<FakeIssue> & { title: string }): FakeIssue {
    const iid = issues.length + 1
    const opened: FakeIssue = {
      iid,
      web_url: `${this.url}/${path}/-/issues/${iid}`,
      description: null,
      labels: [],
      state: 'opened',
      user_notes_count: 0,
      updated_at: new Date().toISOString(),
      ...issue,
    }
    issues.push(opened)
    return opened
  }

  /** Someone changes an issue on the site. */
  edit({ issues }: FakeProject, iid: number, changes: Partial<FakeIssue>): FakeIssue | undefined {
    const issue = issues.find((one) => one.iid === iid)
    return issue && Object.assign(issue, changes, { updated_at: new Date().toISOString() })
  }

  /** Someone comments an issue on the site. GitLab also does, with `system`. */
  comment({ issues }: FakeProject, iid: number, body: string, username = 'grace', system = false) {
    const issue = issues.find((one) => one.iid === iid)
    if (!issue) throw new Error(`No issue ${iid}`)
    const now = new Date().toISOString()
    const id = ++this.#lastNote
    const note = { id, body, author: { username }, created_at: now, updated_at: now, system }
    this.#setNotes(issue, [...this.#notesOf(issue), note])
    return note
  }

  /** Someone changes a comment on the site, or deletes it with null. */
  editComment({ issues }: FakeProject, iid: number, id: number, body: string | null) {
    const issue = issues.find((one) => one.iid === iid)
    const note = issue && this.#notesOf(issue).find((one) => one.id === id)
    if (!note) return undefined
    const updated_at = new Date(Date.now() + 2000).toISOString()
    if (body !== null) Object.assign(note, { body, updated_at })
    this.#setNotes(
      issue,
      this.#notesOf(issue).filter((one) => one !== note || body !== null),
    )
    return note
  }

  #notesOf(issue: FakeIssue): FakeNote[] {
    return this.#notes.get(issue) ?? []
  }

  #setNotes(issue: FakeIssue, notes: FakeNote[]): void {
    this.#notes.set(issue, notes)
    issue.user_notes_count = notes.filter(({ system }) => !system).length
    issue.updated_at = new Date().toISOString()
  }

  async #answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
    let text = ''
    for await (const chunk of request) text += chunk
    const body: unknown = text === '' ? undefined : JSON.parse(text)
    const answer = this.#route(request, body)
    response.writeHead(answer.status, { 'content-type': 'application/json', ...answer.headers })
    response.end(answer.status === 204 ? '' : JSON.stringify(answer.body ?? { message: 'No' }))
  }

  #route({ method = 'GET', url = '/', headers }: IncomingMessage, body: unknown): Answer {
    const { pathname, searchParams } = new URL(url, this.url)
    const path = pathname.replace('/api/v4', '')
    const asked = `${method} ${path}`
    if (this.failure?.matches.test(asked)) return this.failure.answer
    if (headers.authorization !== `Bearer ${this.token}`) return { status: 401 }
    if (method !== 'GET') this.writes.push({ request: asked, body })

    if (asked === 'GET /user') return { status: 200, body: { username: 'ada' } }
    if (asked === 'GET /projects') return { status: 200, body: this.projects.map(this.#show) }
    const [, id, rest] = /^\/projects\/(\d+)(.*)$/.exec(path) ?? []
    const project = this.projects.find((one) => one.id === Number(id))
    if (!project) return { status: 404 }
    if (rest === '') return { status: 200, body: this.#show(project) }

    const [, iid, note] = /^\/issues\/(\d+)\/notes(?:\/(\d+))?$/.exec(rest ?? '') ?? []
    if (iid !== undefined) {
      const issue = project.issues.find((one) => one.iid === Number(iid))
      if (!issue) return { status: 404 }
      if (method === 'GET') return { status: 200, body: this.#notesOf(issue) }
      const text =
        typeof body === 'object' && body !== null && 'body' in body ? String(body.body) : null
      if (method === 'POST') {
        return { status: 201, body: this.comment(project, issue.iid, text ?? '', 'ada') }
      }
      const changed = this.editComment(project, issue.iid, Number(note), text)
      if (!changed) return { status: 404 }
      return method === 'DELETE' ? { status: 204 } : { status: 200, body: changed }
    }

    const written = typeof body === 'object' ? { ...body } : {}
    // Written as one text, read as a list.
    const names = 'labels' in written ? String(written.labels) : undefined
    const labels = names?.split(',').filter((name) => name !== '')
    const sent = { ...written, ...(labels && { labels }) }
    if (method === 'POST' && 'title' in sent) {
      return { status: 201, body: this.open(project, { ...sent, title: String(sent.title) }) }
    }
    if (method === 'PUT') {
      const event = 'state_event' in sent ? sent.state_event : undefined
      const issue = this.edit(project, Number(rest?.split('/').at(-1)), {
        ...sent,
        ...(event !== undefined && { state: event === 'close' ? 'closed' : 'opened' }),
      })
      return issue ? { status: 200, body: issue } : { status: 404 }
    }

    const since = searchParams.get('updated_after')
    const page = Number(searchParams.get('page') ?? 1)
    const found = project.issues.filter(
      ({ updated_at }) => since === null || Date.parse(updated_at) >= Date.parse(since),
    )
    return {
      status: 200,
      body: found.slice((page - 1) * this.pageSize, page * this.pageSize),
      headers: { 'x-next-page': found.length > page * this.pageSize ? String(page + 1) : '' },
    }
  }

  readonly #show = ({ id, path }: FakeProject) => ({
    id,
    path_with_namespace: path,
    web_url: `${this.url}/${path}`,
    description: '',
    visibility: 'private',
  })
}
