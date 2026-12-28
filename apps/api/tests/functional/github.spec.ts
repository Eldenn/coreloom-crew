import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import IssueComment from '#app/comments/models/issue-comment'
import TaskComment from '#app/comments/models/task-comment'
import Connection from '#app/platforms/models/connection'
import Project from '#app/projects/models/project'
import TaskIssue from '#app/sync/models/task-issue'
import { syncQueue } from '#app/sync/services/sync-queue'
import Task from '#app/tasks/models/task'
import { Browser } from '#tests/browser'
import { github } from '#tests/github'
import { logto } from '#tests/logto'

const APP = 'ada/app'
const REF = { id: '1', name: APP }

async function signedIn(name: string): Promise<Browser> {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  return browser
}

/** Someone with a project, linked to `ada/app`, once it is synchronized. */
async function linked() {
  const browser = await signedIn('ada')
  await browser.call('POST', '/api/projects', { name: 'App', prefix: 'APP' })
  const project = await Project.firstOrFail()
  await browser.call('POST', '/api/connections/github', { token: github.token })
  const connection = await Connection.firstOrFail()
  const path = `/api/projects/${project.id}`
  const link = () =>
    browser.call('PUT', `${path}/source`, { connectionId: connection.id, repository: REF })
  const answer = await link()
  await syncQueue.idle()
  const sync = async () => {
    await browser.call('POST', `${path}/source/sync`)
    await syncQueue.idle()
    return (await browser.call('GET', `${path}/source`)).body
  }
  return { browser, path, answer, sync, link, connection }
}

const tasks = async () =>
  (await Task.query().orderBy('number')).map(({ number, title, state }) => [number, title, state])

test.group('GitHub', (group) => {
  group.each.setup(async () => {
    github.reset()
    github.addRepository(APP)
    const truncate = await testUtils.db().truncate()
    return async () => {
      await syncQueue.idle()
      await truncate()
    }
  })

  test('is connected with a token, that never comes back', async ({ assert }) => {
    const ada = await signedIn('ada')
    const wrong = await ada.call('POST', '/api/connections/github', { token: 'no' })
    assert.equal(wrong.status, 422)
    assert.containSubset(wrong.body, { code: 'token_refused' })
    for (const token of ['', 'two words', 'line\nbreak']) {
      const { status } = await ada.call('POST', '/api/connections/github', { token })
      assert.equal(status, 422)
    }

    const body = { token: github.token }
    const { body: answer } = await ada.call('POST', '/api/connections/github', body)
    const connection = await Connection.firstOrFail()
    const { id } = connection
    assert.deepEqual(answer, {
      connection: { id, platform: 'github', server: 'https://github.com', login: 'ada' },
    })
    assert.deepEqual((await ada.call('GET', '/api/connections')).body, {
      connections: [{ id, platform: 'github', server: 'https://github.com', login: 'ada' }],
    })
    assert.notInclude(connection.encryptedToken, github.token)
    assert.containSubset((await ada.call('GET', `/api/connections/${id}/repositories`)).body, {
      repositories: [{ id: '1', name: APP, private: true }],
    })

    await ada.call('POST', '/api/connections/github', body)
    assert.lengthOf(await Connection.all(), 1)

    const grace = await signedIn('grace')
    assert.equal((await grace.call('GET', `/api/connections/${id}/repositories`)).status, 404)
    assert.equal((await grace.call('DELETE', `/api/connections/${id}`)).status, 404)
    assert.equal((await new Browser().call('GET', '/api/connections')).status, 401)
    assert.equal((await ada.call('DELETE', `/api/connections/${id}`)).status, 204)
  })

  test('gives its issues to the project, in their order', async ({ assert }) => {
    github.pageSize = 2
    github.open(APP, { title: 'First', body: 'One\r\nTwo' })
    github.open(APP, { title: 'A pull request', pull_request: {} })
    github.open(APP, { title: 'Finished', state: 'closed', state_reason: 'completed' })
    github.open(APP, { title: 'Dropped', state: 'closed', state_reason: 'not_planned' })
    github.open(APP, { title: 'Last' })
    const { browser, path, answer } = await linked()
    assert.containSubset(answer.body, { source: { repository: APP, syncing: true, error: null } })
    assert.deepEqual(await tasks(), [
      [1, 'First', 'draft'],
      [2, 'Finished', 'done'],
      [3, 'Dropped', 'canceled'],
      [4, 'Last', 'draft'],
    ])
    assert.containSubset((await browser.call('GET', `${path}/tasks/1`)).body, {
      task: {
        description: 'One\nTwo',
        issue: { platform: 'github', number: 1, url: `https://github.com/${APP}/issues/1` },
      },
    })
    assert.containSubset((await browser.call('GET', `${path}/source`)).body, {
      source: { syncing: false, error: null },
    })
    assert.deepEqual(github.writes, [])
  })

  test('and Crew follow each other', async ({ assert }) => {
    github.open(APP, { title: 'First', body: 'Text' })
    github.open(APP, { title: 'Second' })
    const { browser, path, sync } = await linked()

    await browser.call('PATCH', `${path}/tasks/1`, { version: 1, title: 'First, changed here' })
    await syncQueue.idle()
    assert.deepEqual(github.writes, [
      { request: `PATCH /repos/${APP}/issues/1`, body: { title: 'First, changed here' } },
    ])
    await browser.call('POST', `${path}/tasks/1/move`, { version: 2, state: 'canceled' })
    await syncQueue.idle()
    assert.deepEqual(github.writes.at(-1)?.body, { state: 'closed', state_reason: 'not_planned' })
    // Only what GitHub knows.
    await browser.call('PATCH', `${path}/tasks/2`, { version: 1, priority: 'high' })
    await syncQueue.idle()
    assert.lengthOf(github.writes, 2)

    github.edit(APP, 1, { state: 'open', state_reason: 'reopened' })
    github.edit(APP, 2, { title: 'Second, changed there', state: 'closed', state_reason: null })
    github.open(APP, { title: 'Third' })
    await sync()
    await sync()
    assert.deepEqual(await tasks(), [
      [1, 'First, changed here', 'draft'],
      [2, 'Second, changed there', 'done'],
      [3, 'Third', 'draft'],
    ])
    assert.lengthOf(github.writes, 2)
  })

  test('and Crew share their labels', async ({ assert }) => {
    github.open(APP, { title: 'First', labels: [{ name: 'web' }, { name: 'bug' }] })
    const { browser, path, sync } = await linked()
    const labels = async () => (await Task.firstOrFail()).labels
    assert.deepEqual(await labels(), ['bug', 'web'])
    assert.deepEqual(github.writes, [])

    await browser.call('PATCH', `${path}/tasks/1`, { version: 1, labels: ['web', 'api'] })
    await syncQueue.idle()
    assert.deepEqual(github.writes.at(-1)?.body, { labels: ['api', 'web'] })
    github.edit(APP, 1, { labels: [{ name: 'web' }, { name: 'api' }, { name: 'soon' }] })
    await sync()
    assert.deepEqual(await labels(), ['api', 'soon', 'web'])
    assert.lengthOf(github.writes, 1)
  })

  test('sends later what could not be sent', async ({ assert }) => {
    github.open(APP, { title: 'First' })
    const { browser, path, sync } = await linked()
    github.failure = { matches: /^PATCH/, answer: { status: 403 } }
    await browser.call('PATCH', `${path}/tasks/1`, { version: 1, title: 'Changed' })
    await syncQueue.idle()
    assert.containSubset((await browser.call('GET', `${path}/source`)).body, {
      source: { error: 'token_forbidden' },
    })
    github.failure = undefined
    assert.containSubset(await sync(), { source: { error: null } })
    assert.equal(github.repositories.get(APP)?.issues[0]?.title, 'Changed')
  })

  test('says why it cannot be read', async ({ assert }) => {
    const { sync } = await linked()
    const busy = { 'x-ratelimit-remaining': '0' }
    for (const [answer, error] of [
      [{ status: 401 }, 'token_refused'],
      [{ status: 403, headers: busy }, 'platform_busy'],
      [{ status: 404 }, 'repository_missing'],
      [{ status: 500 }, 'platform_failed'],
    ] as const) {
      github.failure = { matches: /^GET/, answer }
      assert.containSubset(await sync(), { source: { error } })
    }
    github.failure = undefined
    github.repositories.set(APP, { id: 99, private: true, issues: [], comments: [] })
    assert.containSubset(await sync(), { source: { error: 'repository_missing' } })
  })

  test('never sends the token to another site', async ({ assert }) => {
    const { sync } = await linked()
    const headers = { link: '<http://localhost:1/steal>; rel="next"' }
    github.failure = { matches: /\/issues$/, answer: { status: 200, body: [], headers } }
    assert.containSubset(await sync(), { source: { error: 'platform_failed' } })
  })

  test('gets the issue of a task from Crew, when asked', async ({ assert }) => {
    const { browser, path } = await linked()
    await browser.call('POST', `${path}/tasks`, {
      title: 'From Crew',
      description: 'Text',
      labels: ['web'],
    })
    await syncQueue.idle()
    assert.deepEqual(github.writes, [])

    const publish = () => browser.call('POST', `${path}/tasks/1/issue`)
    const [first] = await Promise.all([publish(), publish()])
    assert.containSubset(first.body, { task: { issue: { number: 1 } } })
    await syncQueue.idle()
    assert.deepEqual(github.writes, [
      {
        request: `POST /repos/${APP}/issues`,
        body: { title: 'From Crew', body: 'Text', labels: ['web'] },
      },
    ])
    assert.deepEqual(await tasks(), [[1, 'From Crew', 'draft']])
  })

  test('does not bring back a deleted task, nor lose the others', async ({ assert }) => {
    github.open(APP, { title: 'First' })
    github.open(APP, { title: 'Second' })
    const { browser, path, link, sync, connection } = await linked()
    await browser.call('DELETE', `${path}/tasks/1`)
    github.edit(APP, 1, { title: 'Still there' })
    await sync()
    assert.deepEqual(await tasks(), [[2, 'Second', 'draft']])

    assert.equal((await browser.call('DELETE', `${path}/source`)).status, 204)
    assert.deepEqual((await browser.call('GET', `${path}/source`)).body, { source: null })
    assert.equal((await browser.call('POST', `${path}/source/sync`)).status, 404)
    github.edit(APP, 2, { title: 'Second, again' })
    await link()
    await syncQueue.idle()
    assert.deepEqual(await tasks(), [[2, 'Second, again', 'draft']])

    await browser.call('DELETE', `/api/connections/${connection.id}`)
    assert.deepEqual((await browser.call('GET', `${path}/source`)).body, { source: null })
    assert.lengthOf(await tasks(), 1)
  })

  test('lets a task go on when its issue is deleted', async ({ assert }) => {
    github.open(APP, { title: 'First' })
    const { browser, path } = await linked()
    github.failure = { matches: /^PATCH/, answer: { status: 410 } }
    await browser.call('PATCH', `${path}/tasks/1`, { version: 1, title: 'Alone' })
    await syncQueue.idle()
    assert.lengthOf(await TaskIssue.all(), 0)
    assert.containSubset((await browser.call('GET', `${path}/tasks/1`)).body, {
      task: { title: 'Alone', issue: null },
    })
  })

  test('closes a task whose criteria are not checked, that people can still check', async ({
    assert,
  }) => {
    github.open(APP, { title: 'First' })
    const { browser, path, sync } = await linked()
    const criteria = (version: number, ...checked: boolean[]) =>
      browser.call('PUT', `${path}/tasks/1/criteria`, {
        version,
        criteria: checked.map((one) => ({ text: 'A', checked: one })),
      })
    await criteria(1, false, false)
    github.edit(APP, 1, { state: 'closed', state_reason: 'completed' })
    await sync()
    assert.equal((await criteria(3, true, false)).status, 200)
    assert.equal((await criteria(4, true, true)).status, 200)
    assert.equal((await criteria(5, true, false)).status, 422)
  })

  test('and Crew share their comments', async ({ assert }) => {
    github.pageSize = 2
    github.open(APP, { title: 'First' })
    github.open(APP, { title: 'A pull request', pull_request: {} })
    const hers = github.comment(APP, 1, 'From grace')
    github.comment(APP, 2, 'On the pull request')
    const mine = github.comment(APP, 1, 'From ada', 'ada')
    const { browser, path, sync } = await linked()
    const comments = `${path}/tasks/1/comments`
    const texts = async () => (await TaskComment.query().orderBy('id')).map(({ text }) => text)
    const { body } = await browser.call('GET', comments)
    assert.containSubset(body, {
      total: 2,
      comments: [
        { author: 'grace', mine: false, text: 'From grace', editedAt: null, url: hers.html_url },
        { author: 'ada', mine: true, text: 'From ada' },
      ],
    })
    const [first, second] = await TaskComment.query().orderBy('id')
    const edit = (id: number | undefined, text: string) =>
      browser.call('PATCH', `${comments}/${id}`, { text })
    // The words of someone else are theirs.
    assert.equal((await edit(first?.id, 'No')).status, 404)

    await browser.call('POST', comments, { text: 'From Crew' })
    await syncQueue.idle()
    await edit(second?.id, 'From ada, edited')
    await syncQueue.idle()
    const at = `/repos/${APP}/issues`
    assert.deepEqual(github.writes, [
      { request: `POST ${at}/1/comments`, body: { body: 'From Crew' } },
      { request: `PATCH ${at}/comments/${mine.id}`, body: { body: 'From ada, edited' } },
    ])
    // Nothing comes back twice.
    await sync()
    await sync()
    assert.deepEqual(await texts(), ['From grace', 'From ada, edited', 'From Crew'])
    assert.lengthOf(github.writes, 2)

    github.editComment(APP, hers.id, 'From grace, edited')
    github.editComment(APP, mine.id, null)
    github.comment(APP, 1, 'Another')
    await sync()
    assert.deepEqual(await texts(), ['From grace, edited', 'From Crew', 'Another'])

    const third = await TaskComment.findByOrFail('text', 'From Crew')
    await browser.call('DELETE', `${comments}/${third.id}`)
    await syncQueue.idle()
    assert.match(github.writes.at(-1)?.request ?? '', /^DELETE .*\/issues\/comments\/\d+$/)
    await sync()
    assert.deepEqual(await texts(), ['From grace, edited', 'Another'])
    assert.lengthOf(await IssueComment.all(), 2)
  })

  test('is told apart in the history of a task', async ({ assert }) => {
    github.open(APP, { title: 'First' })
    const { browser, path, sync } = await linked()
    github.edit(APP, 1, { title: 'Renamed', state: 'closed', state_reason: 'completed' })
    await sync()
    const byGithub = { author: null, platform: 'github' }
    const { body } = await browser.call('GET', `${path}/tasks/1/events`)
    assert.containSubset(body, {
      total: 3,
      events: [
        { ...byGithub, change: { type: 'state', before: 'draft', after: 'done' } },
        { ...byGithub, change: { type: 'title', before: 'First', after: 'Renamed' } },
        { ...byGithub, change: { type: 'created' } },
      ],
    })

    // What Crew sends does not come back as a change of GitHub.
    await browser.call('PATCH', `${path}/tasks/1`, { version: 2, title: 'Again' })
    await sync()
    await browser.call('POST', `${path}/tasks`, { title: 'Second' })
    await browser.call('POST', `${path}/tasks/2/issue`)
    await sync()
    assert.containSubset((await browser.call('GET', `${path}/tasks/1/events`)).body, { total: 4 })
    assert.containSubset((await browser.call('GET', `${path}/tasks/2/events`)).body, {
      total: 2,
      events: [
        {
          platform: null,
          change: { type: 'issue', before: null, after: { platform: 'github', number: 2 } },
        },
        { platform: null, change: { type: 'created' } },
      ],
    })

    github.failure = { matches: /PATCH .*\/issues\/2$/, answer: { status: 410 } }
    await browser.call('PATCH', `${path}/tasks/2`, { version: 1, title: 'Alone' })
    await syncQueue.idle()
    github.failure = undefined
    assert.containSubset((await browser.call('GET', `${path}/tasks/2/events`)).body, {
      total: 4,
      events: [{ ...byGithub, change: { type: 'issue', after: null } }],
    })
  })

  test('keeps its comments when a task is deleted in Crew', async ({ assert }) => {
    github.open(APP, { title: 'First' })
    const { browser, path, sync } = await linked()
    await browser.call('POST', `${path}/tasks/1/comments`, { text: 'Stays there' })
    await syncQueue.idle()
    await browser.call('DELETE', `${path}/tasks/1`)
    await sync()
    assert.lengthOf(github.repositories.get(APP)?.comments ?? [], 1)
    assert.lengthOf(await TaskComment.all(), 0)
  })

  test('gets a comment once, even when Crew did not hear that it arrived', async ({ assert }) => {
    github.open(APP, { title: 'First' })
    const { browser, path, sync } = await linked()
    await browser.call('POST', `${path}/tasks/1/comments`, { text: 'Once' })
    await syncQueue.idle()
    await IssueComment.query().delete()
    await sync()
    assert.lengthOf(github.repositories.get(APP)?.comments ?? [], 1)
    assert.lengthOf(await TaskComment.all(), 1)
  })

  test('gets the other comments when it refuses one', async ({ assert }) => {
    github.open(APP, { title: 'Locked' })
    github.open(APP, { title: 'Second' })
    const { browser, path, sync } = await linked()
    github.failure = { matches: /POST .*\/1\/comments/, answer: { status: 403 } }
    await browser.call('POST', `${path}/tasks/1/comments`, { text: 'Refused' })
    await browser.call('POST', `${path}/tasks/2/comments`, { text: 'Accepted' })
    await syncQueue.idle()
    const { comments = [] } = github.repositories.get(APP) ?? {}
    assert.deepEqual(
      comments.map(({ body }) => body),
      ['Accepted'],
    )
    github.failure = undefined
    assert.containSubset(await sync(), { source: { error: null } })
    assert.lengthOf(comments, 2)
  })

  test('is linked by the owner of the project, to a repository that exists', async ({ assert }) => {
    const { browser, path, connection } = await linked()
    const link = (by: Browser, name: string, id = '1') =>
      by.call('PUT', `${path}/source`, {
        connectionId: connection.id,
        repository: { id, name },
      })
    for (const wrong of ['app', '../user', 'ada/..', 'ada/./app', '/ada/app', 'ada/app?x=1']) {
      assert.equal((await link(browser, wrong)).status, 422, wrong)
    }
    for (const missing of [await link(browser, 'ada/none'), await link(browser, APP, '9')]) {
      assert.containSubset(missing.body, { code: 'repository_missing' })
    }
    assert.equal((await link(browser, APP, '../1')).status, 422)
    const grace = await signedIn('grace')
    for (const { status } of [
      await link(grace, APP),
      await grace.call('GET', `${path}/source`),
      await grace.call('DELETE', `${path}/source`),
      await grace.call('POST', `${path}/source/sync`),
      await grace.call('POST', `${path}/tasks/1/issue`),
    ]) {
      assert.equal(status, 404)
    }
    await grace.call('POST', '/api/projects', { name: 'Hers', prefix: 'HERS' })
    const hers = await Project.query().orderBy('id', 'desc').firstOrFail()
    // Nor with the account of someone else.
    const body = { connectionId: connection.id, repository: REF }
    assert.equal((await grace.call('PUT', `/api/projects/${hers.id}/source`, body)).status, 404)
  })
})
