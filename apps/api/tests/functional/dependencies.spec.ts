import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import Project from '#app/projects/models/project'
import Task from '#app/tasks/models/task'
import { Browser } from '#tests/browser'
import { logto } from '#tests/logto'

/** Someone with a project and its first tasks. */
async function withTasks(count: number, name = 'ada') {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  await browser.call('POST', '/api/projects', { name: 'Crew', prefix: 'CREW' })
  const project = await Project.query().orderBy('id', 'desc').firstOrFail()
  const path = `/api/projects/${project.id}/tasks`
  for (let number = 1; number <= count; number++) {
    await browser.call('POST', path, { title: `Task ${number}` })
  }
  const versionOf = async (number: number) =>
    (await Task.query().where({ projectId: project.id, number }).firstOrFail()).version
  return {
    browser,
    path,
    require: async (number: number, ...requires: number[]) =>
      browser.call('PUT', `${path}/${number}/dependencies`, {
        version: await versionOf(number),
        requires,
      }),
    move: async (number: number, state: string) =>
      browser.call('POST', `${path}/${number}/move`, { version: await versionOf(number), state }),
    read: async (number: number) => (await browser.call('GET', `${path}/${number}`)).body,
  }
}

test.group('Dependencies', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('block a task until they are done', async ({ assert }) => {
    const { browser, path, require, move, read } = await withTasks(3)
    const { body } = await require(1, 3, 2)
    assert.containSubset(body, {
      task: {
        version: 2,
        blocked: true,
        requires: [
          { number: 2, title: 'Task 2', state: 'draft' },
          { number: 3, title: 'Task 3', state: 'draft' },
        ],
      },
    })
    assert.containSubset(await read(2), {
      task: { blocked: false, requiredBy: [{ number: 1, title: 'Task 1', state: 'draft' }] },
    })
    const refused = await move(1, 'in_progress')
    assert.equal(refused.status, 422)
    assert.containSubset(refused.body, { code: 'dependencies_open' })
    assert.containSubset((await browser.call('GET', `${path}?state=blocked`)).body, {
      total: 1,
      tasks: [{ number: 1, blocked: true }],
    })
    assert.containSubset((await browser.call('GET', '/api/projects')).body, {
      projects: [{ open: 3, blocked: 1 }],
    })

    await move(2, 'done')
    assert.containSubset(await read(1), { task: { blocked: true } })
    await move(3, 'canceled')
    assert.containSubset(await read(1), { task: { blocked: false } })
    assert.equal((await move(1, 'in_progress')).status, 200)
    assert.containSubset((await browser.call('GET', `${path}?state=blocked`)).body, { total: 0 })
    assert.containSubset((await browser.call('GET', '/api/projects')).body, {
      projects: [{ open: 1, blocked: 0 }],
    })

    // Work that has begun can meet something new to wait for.
    await browser.call('POST', path, { title: 'Task 4' })
    assert.containSubset((await require(1, 4)).body, {
      task: { state: 'in_progress', blocked: true, requires: [{ number: 4 }] },
    })
    await browser.call('DELETE', `${path}/4`)
    assert.containSubset(await read(1), { task: { blocked: false, requires: [] } })
  })

  test('never make a loop', async ({ assert }) => {
    const { require, read } = await withTasks(4)
    for (const [number, required] of [
      [1, 2],
      [2, 3],
      [3, 4],
    ] as const) {
      assert.equal((await require(number, required)).status, 200)
    }
    for (const [number, required] of [
      [1, 1],
      [2, 1],
      [4, 1],
    ] as const) {
      const loop = await require(number, required)
      assert.equal(loop.status, 422)
      assert.containSubset(loop.body, { code: 'dependency_loop' })
    }
    assert.containSubset(await read(4), { task: { version: 1, requires: [] } })
    // Another way to the same task is not a loop.
    assert.equal((await require(1, 2, 4)).status, 200)
    assert.equal((await require(3)).status, 200)

    const both = await Promise.all([require(3, 4), require(4, 3)])
    assert.deepEqual(both.map(({ status }) => status).sort(), [200, 422])
  })

  test('stay in one project', async ({ assert }) => {
    const { require, browser, path } = await withTasks(2)
    assert.equal((await require(1, 9)).status, 404)
    assert.equal((await require(1, 0)).status, 422)
    const { browser: grace } = await withTasks(1, 'grace')
    const body = { version: 1, requires: [2] }
    assert.equal((await grace.call('PUT', `${path}/1/dependencies`, body)).status, 404)
    assert.equal((await new Browser().call('PUT', `${path}/1/dependencies`, body)).status, 401)
    const late = await browser.call('PUT', `${path}/1/dependencies`, { version: 9, requires: [2] })
    assert.containSubset(late.body, { code: 'stale' })
  })
})

test.group('Links', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('lead to safe pages', async ({ assert }) => {
    const { browser, path } = await withTasks(1)
    const links = [
      { url: 'https://example.com/a?b=c#d', label: 'The "plan"' },
      { url: 'https://example.com/', label: null },
    ]
    const change = (version: number, list: object[]) =>
      browser.call('PATCH', `${path}/1`, { version, links: list })
    assert.containSubset((await change(1, links)).body, { task: { version: 2, links } })
    assert.containSubset((await browser.call('GET', `${path}/1`)).body, { task: { links } })
    for (const url of [
      'javascript:alert(1)',
      'http://example.com',
      'data:text/html,x',
      'example.com',
      'https://',
    ]) {
      assert.equal((await change(2, [{ url, label: null }])).status, 422, url)
    }
    assert.containSubset((await change(2, [])).body, { task: { links: [] } })
  })
})
