import { once } from 'node:events'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

type FakeIssue = {
  number: number
  html_url: string
  title: string
  body: string | null
  labels: { name: string }[]
  state: 'open' | 'closed'
  state_reason: string | null
  updated_at: string
  pull_request?: object
}
type FakeComment = {
  id: number
  html_url: string
  issue_url: string
  body: string
  user: { login: string } | null
  created_at: string
  updated_at: string
}
type FakeRepository = {
  id: number
  private: boolean
  issues: FakeIssue[]
  comments: FakeComment[]
}
type Answer = { status: number; body?: unknown; headers?: Record<string, string> }

/** The part of GitHub that Crew uses, for one account. The browser tests of apps/web use it too. */
export class FakeGithub {
  url = ''
  token = 'github_pat_ada'
  /** By name, with the owner. */
  readonly repositories = new Map<string, FakeRepository>()
  /** What Crew changed, such as `PATCH /repos/ada/app/issues/1`. */
  readonly writes: { request: string; body: unknown }[] = []
  /** Given instead of an answer to what matches. */
  failure: { matches: RegExp; answer: Answer } | undefined
  pageSize = 100
  #lastComment = 0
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
    this.repositories.clear()
    this.writes.length = 0
    this.failure = undefined
    this.pageSize = 100
  }

  addRepository(name: string): FakeRepository {
    const repository = { id: this.repositories.size + 1, private: true, issues: [], comments: [] }
    this.repositories.set(name, repository)
    return repository
  }

  /** Someone opens an issue on the site. */
  open(name: string, issue: Partial<FakeIssue> & { title: string }): FakeIssue {
    const { issues } = this.#repository(name)
    const number = issues.length + 1
    const opened: FakeIssue = {
      number,
      html_url: `https://github.com/${name}/issues/${number}`,
      body: null,
      labels: [],
      state: 'open',
      state_reason: null,
      updated_at: new Date().toISOString(),
      ...issue,
    }
    issues.push(opened)
    return opened
  }

  /** Someone changes an issue on the site. */
  edit(name: string, number: number, changes: Partial<FakeIssue>): FakeIssue {
    const issue = this.#repository(name).issues.find((one) => one.number === number)
    if (!issue) throw new Error(`No issue ${number}`)
    return Object.assign(issue, changes, { updated_at: new Date().toISOString() })
  }

  /** Someone comments an issue, or a pull request, on the site. */
  comment(name: string, number: number, body: string, login = 'grace'): FakeComment {
    const repository = this.#repository(name)
    const kind = this.edit(name, number, {}).pull_request ? 'pull' : 'issues'
    const id = ++this.#lastComment
    const now = new Date().toISOString()
    const comment = {
      id,
      html_url: `https://github.com/${name}/${kind}/${number}#issuecomment-${id}`,
      issue_url: `${this.url}/repos/${name}/issues/${number}`,
      ...{ body, user: { login }, created_at: now, updated_at: now },
    }
    repository.comments.push(comment)
    return comment
  }

  /** Someone changes a comment on the site, or deletes it with null. */
  editComment(name: string, id: number, body: string | null): FakeComment | undefined {
    const { comments } = this.#repository(name)
    const comment = comments.find((one) => one.id === id)
    if (!comment) return undefined
    this.edit(name, Number(comment.issue_url.split('/').at(-1)), {})
    if (body === null) comments.splice(comments.indexOf(comment), 1)
    // Later than its creation, even when a test is fast.
    const updated_at = new Date(Date.now() + 2000).toISOString()
    return Object.assign(comment, body !== null && { body, updated_at })
  }

  #repository(name: string): FakeRepository {
    const repository = this.repositories.get(name)
    if (!repository) throw new Error(`No repository ${name}`)
    return repository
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
    const asked = `${method} ${pathname}`
    if (this.failure?.matches.test(asked)) return this.failure.answer
    if (headers.authorization !== `Bearer ${this.token}`) return { status: 401 }
    if (method !== 'GET') this.writes.push({ request: asked, body })

    if (asked === 'GET /user') return { status: 200, body: { login: 'ada' } }
    if (asked === 'GET /user/repos') {
      return { status: 200, body: [...this.repositories.keys()].map((name) => this.#show(name)) }
    }
    const [, name = '', rest = ''] = /^\/repos\/([^/]+\/[^/]+)(.*)$/.exec(pathname) ?? []
    const repository = this.repositories.get(name)
    if (!repository) return { status: 404 }
    if (rest === '') return { status: 200, body: this.#show(name) }

    const sent = typeof body === 'object' ? { ...body } : {}
    // Written as names, read as objects.
    const labels = 'labels' in sent && Array.isArray(sent.labels) ? sent.labels : undefined
    const changes = { ...sent, ...(labels && { labels: labels.map((name) => ({ name })) }) }
    if (asked.startsWith('POST') && rest === '/issues' && 'title' in changes) {
      return {
        status: 201,
        body: { ...this.open(name, { ...changes, title: String(changes.title) }), comments: 0 },
      }
    }
    const text = 'body' in sent ? String(sent.body) : ''
    const [, about] = /^\/issues\/(\d+)\/comments$/.exec(rest) ?? []
    if (method === 'POST') {
      return { status: 201, body: this.comment(name, Number(about), text, 'ada') }
    }
    const [, id] = /^\/issues\/comments\/(\d+)$/.exec(rest) ?? []
    if (id !== undefined) {
      const deleted = method === 'DELETE'
      const comment = this.editComment(name, Number(id), deleted ? null : text)
      if (!comment) return { status: 404 }
      return deleted ? { status: 204 } : { status: 200, body: comment }
    }
    const number = Number(/^\/issues\/(\d+)$/.exec(rest)?.[1])
    if (method === 'PATCH') {
      return { status: 200, body: { ...this.edit(name, number, changes), comments: 0 } }
    }

    const since = searchParams.get('since')
    const page = Number(searchParams.get('page') ?? 1)
    const inIssue = (comment: FakeComment, issue: number | string) =>
      comment.issue_url.endsWith(`/${issue}`)
    const list = rest.endsWith('/comments')
      ? repository.comments.filter((one) => about === undefined || inIssue(one, about))
      : repository.issues.map((issue) => ({
          ...issue,
          comments: repository.comments.filter((one) => inIssue(one, issue.number)).length,
        }))
    const found = list.filter(
      ({ updated_at }) => since === null || Date.parse(updated_at) >= Date.parse(since),
    )
    const more = found.length > page * this.pageSize
    searchParams.set('page', String(page + 1))
    return {
      status: 200,
      body: found.slice((page - 1) * this.pageSize, page * this.pageSize),
      headers: more ? { link: `<${this.url}${pathname}?${searchParams}>; rel="next"` } : {},
    }
  }

  #show(name: string) {
    const { id, private: hidden } = this.#repository(name)
    return {
      id,
      full_name: name,
      html_url: `https://github.com/${name}`,
      description: null,
      private: hidden,
      has_issues: true,
      archived: false,
    }
  }
}
