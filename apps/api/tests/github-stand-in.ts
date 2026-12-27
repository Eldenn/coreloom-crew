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
type FakeRepository = { id: number; private: boolean; issues: FakeIssue[] }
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
    const repository = { id: this.repositories.size + 1, private: true, issues: [] }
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
    response.end(JSON.stringify(answer.body ?? { message: 'No' }))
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
      return { status: 201, body: this.open(name, { ...changes, title: String(changes.title) }) }
    }
    const number = Number(/^\/issues\/(\d+)$/.exec(rest)?.[1])
    if (method === 'PATCH') return { status: 200, body: this.edit(name, number, changes) }

    const since = searchParams.get('since')
    const page = Number(searchParams.get('page') ?? 1)
    const found = repository.issues.filter(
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
