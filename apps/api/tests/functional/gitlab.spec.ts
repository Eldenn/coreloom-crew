import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import TaskComment from '#app/comments/models/task-comment'
import Connection from '#app/platforms/models/connection'
import Project from '#app/projects/models/project'
import { syncQueue } from '#app/sync/services/sync-queue'
import Task from '#app/tasks/models/task'
import { Browser } from '#tests/browser'
import { FakeGitlab } from '#tests/gitlab-stand-in'
import { logto } from '#tests/logto'

const gitlab = await new FakeGitlab().start()

async function signedIn(): Promise<Browser> {
  logto.person = { sub: 'ada', name: 'ada' }
  const browser = new Browser()
  await browser.signIn()
  return browser
}

const connect = (browser: Browser, server = gitlab.url) =>
  browser.call('POST', '/api/connections/gitlab', { server, token: gitlab.token })

/** Someone with a project, linked to one of GitLab, once it is synchronized. */
async function linked(repository: { id: number; path: string }) {
  const browser = await signedIn()
  await browser.call('POST', '/api/projects', { name: 'App', prefix: 'APP' })
  await connect(browser)
  const { id: connectionId } = await Connection.firstOrFail()
  const path = `/api/projects/${(await Project.firstOrFail()).id}`
  const answer = await browser.call('PUT', `${path}/source`, {
    connectionId,
    repository: { id: String(repository.id), name: repository.path },
  })
  await syncQueue.idle()
  const sync = async () => {
    await browser.call('POST', `${path}/source/sync`)
    await syncQueue.idle()
    return (await browser.call('GET', `${path}/source`)).body
  }
  return { browser, path, sync, answer }
}

const tasks = async () =>
  (await Task.query().orderBy('number')).map(({ number, title, state }) => [number, title, state])

test.group('GitLab', (group) => {
  group.teardown(() => gitlab.close())
  group.each.setup(async () => {
    gitlab.reset()
    const truncate = await testUtils.db().truncate()
    return async () => {
      await syncQueue.idle()
      await truncate()
    }
  })

  test('is on the server people give, reached safely', async ({ assert }) => {
    const ada = await signedIn()
    for (const server of [
      'http://gitlab.example.com',
      'https://ada:secret@gitlab.example.com',
      'https://gitlab.example.com/?a=1',
      'https://gitlab.example.com/../x',
      'file:///etc/passwd',
      'gitlab.example.com',
    ]) {
      assert.equal((await connect(ada, server)).status, 422, server)
    }
    assert.containSubset((await connect(ada, 'http://localhost:1')).body, {
      code: 'platform_unreachable',
    })
    const moved = { status: 302, headers: { location: `${gitlab.url}/api/v4/projects` } }
    gitlab.failure = { matches: /user/, answer: moved }
    assert.containSubset((await connect(ada)).body, { code: 'platform_unreachable' })
    gitlab.failure = { matches: /user/, answer: { status: 200, body: { hello: 'you' } } }
    assert.containSubset((await connect(ada)).body, { code: 'platform_failed' })
    gitlab.failure = undefined
    assert.lengthOf(await Connection.all(), 0)

    gitlab.addProject('team/tools/app')
    assert.containSubset((await connect(ada, `${gitlab.url}/`)).body, {
      connection: { platform: 'gitlab', server: gitlab.url, login: 'ada' },
    })
    await connect(ada)
    const connection = await Connection.firstOrFail()
    assert.lengthOf(await Connection.all(), 1)
    const repositories = `/api/connections/${connection.id}/repositories`
    assert.containSubset((await ada.call('GET', repositories)).body, {
      repositories: [{ id: '40', name: 'team/tools/app', description: null }],
    })
  })

  test('gives its issues to the project, and follows them', async ({ assert }) => {
    gitlab.pageSize = 2
    const app = gitlab.addProject('team/tools/app')
    gitlab.open(app, { title: 'First', description: 'Text' })
    gitlab.open(app, { title: 'Second', state: 'closed' })
    gitlab.open(app, { title: 'Third' })
    const { browser, path, sync, answer } = await linked(app)
    assert.containSubset(answer.body, {
      source: { platform: 'gitlab', repository: 'team/tools/app' },
    })
    assert.deepEqual(await tasks(), [
      [1, 'First', 'draft'],
      [2, 'Second', 'done'],
      [3, 'Third', 'draft'],
    ])

    await browser.call('PATCH', `${path}/tasks/1`, { version: 1, description: null })
    await browser.call('POST', `${path}/tasks/1/move`, { version: 2, state: 'canceled' })
    await syncQueue.idle()
    assert.containSubset(app.issues[0], { title: 'First', description: '', state: 'closed' })
    // Not `done`: GitLab does not say why an issue is closed, but Crew knows.
    await sync()
    gitlab.edit(app, 2, { state: 'opened' })
    // The project moves to another group: its id does not.
    app.path = 'team/app'
    assert.containSubset(await sync(), { source: { repository: 'team/app', error: null } })
    assert.deepEqual(await tasks(), [
      [1, 'First', 'canceled'],
      [2, 'Second', 'draft'],
      [3, 'Third', 'draft'],
    ])
    await browser.call('POST', `${path}/tasks/2/move`, { version: 2, state: 'canceled' })
    await syncQueue.idle()
    await browser.call('POST', `${path}/tasks/2/move`, { version: 3, state: 'draft' })
    await syncQueue.idle()
    assert.deepEqual(gitlab.writes.at(-1), {
      request: 'PUT /projects/40/issues/2',
      body: { state_event: 'reopen' },
    })

    await browser.call('PATCH', `${path}/tasks/3`, { version: 1, labels: ['web', 'api'] })
    await syncQueue.idle()
    assert.deepEqual(gitlab.writes.at(-1)?.body, { labels: 'api,web' })
    gitlab.edit(app, 3, { labels: ['web'] })
    await sync()
    assert.deepEqual((await Task.findByOrFail('number', 3)).labels, ['web'])

    await browser.call('POST', `${path}/tasks`, { title: 'From Crew' })
    assert.containSubset((await browser.call('POST', `${path}/tasks/4/issue`)).body, {
      task: { issue: { platform: 'gitlab', number: 4 } },
    })
  })

  test('lets a task go on when its issue is deleted', async ({ assert }) => {
    const app = gitlab.addProject('team/app')
    gitlab.open(app, { title: 'First' })
    const { browser, path } = await linked(app)
    app.issues.length = 0
    await browser.call('PATCH', `${path}/tasks/1`, { version: 1, title: 'Alone' })
    await syncQueue.idle()
    assert.containSubset((await browser.call('GET', `${path}/source`)).body, {
      source: { error: null },
    })
    assert.containSubset((await browser.call('GET', `${path}/tasks/1`)).body, {
      task: { title: 'Alone', issue: null },
    })
  })

  test('and Crew share their comments', async ({ assert }) => {
    const project = gitlab.addProject('group/app')
    gitlab.open(project, { title: 'First' })
    gitlab.open(project, { title: 'Second' })
    const hers = gitlab.comment(project, 1, 'From grace')
    gitlab.comment(project, 1, 'changed the description', 'grace', true)
    const { browser, path, sync } = await linked(project)
    const comments = `${path}/tasks/1/comments`
    assert.containSubset((await browser.call('GET', comments)).body, {
      total: 1,
      comments: [
        {
          ...{ author: 'grace', mine: false, text: 'From grace' },
          url: `${gitlab.url}/group/app/-/issues/1#note_${hers.id}`,
        },
      ],
    })
    await browser.call('POST', comments, { text: 'From Crew' })
    await syncQueue.idle()
    const mine = await TaskComment.findByOrFail('text', 'From Crew')
    await browser.call('PATCH', `${comments}/${mine.id}`, { text: 'Edited' })
    await syncQueue.idle()
    gitlab.editComment(project, 1, hers.id, null)
    await sync()
    const texts = async () => (await TaskComment.all()).map(({ text }) => text)
    assert.deepEqual(await texts(), ['Edited'])
    await browser.call('DELETE', `${comments}/${mine.id}`)
    await syncQueue.idle()
    const at = `/projects/${project.id}/issues/1/notes`
    assert.deepEqual(
      gitlab.writes.map(({ request }) => request.replace(/notes\/\d+/, 'notes/n')),
      [`POST ${at}`, `PUT ${at}/n`, `DELETE ${at}/n`],
    )
    assert.containSubset(await sync(), { source: { error: null } })
    assert.deepEqual(await texts(), [])
  })
})
