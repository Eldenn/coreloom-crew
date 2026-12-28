import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import Project from '#app/projects/models/project'
import { Browser } from '#tests/browser'
import { logto } from '#tests/logto'

async function withProject(name = 'ada') {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  await browser.call('POST', '/api/projects', { name: 'Crew', prefix: 'CREW' })
  const { id } = await Project.query().orderBy('id', 'desc').firstOrFail()
  return { browser, id, path: `/api/projects/${id}` }
}

/** Many tasks at once: one in four is open. */
async function fill(id: number, count: number): Promise<void> {
  await db.rawQuery(
    `insert into tasks
        (project_id, number, title, description, state, priority, position, version, labels, created_at, updated_at)
      select :id, n, 'Task ' || n, repeat('Some text. ', 50),
        (array['done', 'done', 'canceled', 'draft'])[n % 4 + 1], 'normal', n, 1, '{}', now(), now()
      from generate_series(1, :count) n`,
    { id, count },
  )
}

test.group('The list of the tasks', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('finds a task in any of the projects of someone', async ({ assert }) => {
    const { browser, path } = await withProject()
    const other = await browser.call('POST', '/api/projects', { name: 'Hub', prefix: 'HUB' })
    assert.equal(other.status, 201)
    const { id } = await Project.query().where({ prefix: 'HUB' }).firstOrFail()
    for (const [where, task] of [
      [path, { title: 'Sign in' }],
      [path, { title: 'Sign out', description: 'HUB-1 first' }],
      [`/api/projects/${id}`, { title: 'Catalog', description: 'Sign the images' }],
      [`/api/projects/${id}`, { title: 'Signed 1' }],
    ] as const) {
      assert.equal((await browser.call('POST', `${where}/tasks`, task)).status, 201)
    }
    await browser.call('POST', `${path}/tasks/2/move`, { version: 1, state: 'canceled' })
    const find = async (search: string, from = browser) => {
      const { body } = await from.call('GET', `/api/tasks?${new URLSearchParams({ search })}`)
      if (typeof body !== 'object' || body === null || !('tasks' in body)) return body
      const { tasks } = body
      return Array.isArray(tasks) ? tasks.map(({ prefix, number }) => `${prefix}-${number}`) : tasks
    }
    // The titles before the descriptions, and what is closed after what is open.
    assert.deepEqual(await find('sign'), ['HUB-2', 'CREW-1', 'CREW-2', 'HUB-1'])
    // The task itself comes first.
    assert.deepEqual(await find('hub-1'), ['HUB-1', 'CREW-2'])
    assert.deepEqual(await find('1'), ['HUB-1', 'CREW-1', 'HUB-2', 'CREW-2'])
    assert.deepEqual(await find('%'), [])
    assert.deepEqual((await browser.call('GET', '/api/tasks?search=catalog')).body, {
      tasks: [{ projectId: id, prefix: 'HUB', number: 1, title: 'Catalog', state: 'draft' }],
    })
    for (const wrong of ['', 'search=', `search=${'x'.repeat(201)}`]) {
      assert.equal((await browser.call('GET', `/api/tasks?${wrong}`)).status, 422)
    }

    const someoneElse = await withProject('grace')
    assert.deepEqual(await find('sign', someoneElse.browser), [])
    assert.deepEqual(await find('hub-1', someoneElse.browser), [])
    assert.equal((await new Browser().call('GET', '/api/tasks?search=sign')).status, 401)
  })

  test('finds tasks', async ({ assert }) => {
    const { browser, path } = await withProject()
    for (const task of [
      { title: 'Sign in', priority: 'low', labels: ['web', 'auth'] },
      { title: 'Sign out 100%', description: 'Of every app', priority: 'urgent', labels: ['auth'] },
      { title: 'Board', labels: ['web', 'web', ' it is, "new" '] },
      { title: 'Release 2', priority: 'high' },
    ]) {
      assert.equal((await browser.call('POST', `${path}/tasks`, task)).status, 201)
    }
    await browser.call('POST', `${path}/tasks/3/move`, { version: 1, state: 'canceled' })
    const find = async (search: Record<string, string>) => {
      const { body } = await browser.call('GET', `${path}/tasks?${new URLSearchParams(search)}`)
      if (typeof body !== 'object' || body === null || !('tasks' in body)) return body
      const { tasks } = body
      return Array.isArray(tasks) ? tasks.map(({ number }) => number) : tasks
    }
    for (const [search, found] of [
      [{}, [4, 2, 1]],
      [{ state: 'all' }, [4, 3, 2, 1]],
      [{ state: 'closed' }, [3]],
      [{ state: 'canceled' }, [3]],
      [{ state: 'ready' }, []],
      [{ search: 'SIGN' }, [2, 1]],
      [{ search: 'every app' }, [2]],
      [{ search: '%' }, [2]],
      [{ search: '_' }, []],
      [{ search: '\\' }, []],
      // A number, or a text with it.
      [{ search: '2' }, [4, 2]],
      [{ search: 'crew-1' }, [1]],
      [{ search: '#4' }, [4]],
      [{ search: '99999999999' }, []],
      [{ priority: 'urgent' }, [2]],
      [{ label: 'web' }, [1]],
      [{ label: 'web', state: 'all' }, [3, 1]],
      [{ label: 'it is, "new"', state: 'all' }, [3]],
      [{ label: 'auth', search: 'out' }, [2]],
      [{ sort: 'oldest' }, [1, 2, 4]],
      [{ sort: 'priority' }, [2, 4, 1]],
      [{ sort: 'updated', state: 'all' }, [3, 4, 2, 1]],
      [{ page: '2' }, []],
    ] as const) {
      assert.deepEqual(await find(search), found, JSON.stringify(search))
    }
    for (const wrong of ['state=waiting', 'page=0', 'sort=size', `search=${'x'.repeat(201)}`]) {
      assert.equal((await browser.call('GET', `${path}/tasks?${wrong}`)).status, 422)
    }
    assert.deepEqual((await browser.call('GET', `${path}/labels`)).body, {
      labels: ['auth', 'it is, "new"', 'web'],
    })

    const changed = await browser.call('PATCH', `${path}/tasks/1`, { version: 1, labels: [] })
    assert.containSubset(changed.body, { task: { labels: [], version: 2 } })
    assert.deepEqual(await find({ label: 'web' }), [])

    const { browser: grace } = await withProject('grace')
    for (const address of ['tasks', 'board', 'labels']) {
      assert.equal((await grace.call('GET', `${path}/${address}`)).status, 404)
      assert.equal((await new Browser().call('GET', `${path}/${address}`)).status, 401)
    }
  })

  test('and the board stay quick with thousands of tasks', async ({ assert }) => {
    const { browser, id, path } = await withProject()
    await fill(id, 5000)
    const quick = async (address: string) => {
      const start = performance.now()
      const { body } = await browser.call('GET', `${path}/${address}`)
      const took = performance.now() - start
      // 300 ms is what people are promised. A shared machine gets more.
      assert.isBelow(took, 1000, address)
      return { body, took: Math.round(took) }
    }
    assert.containSubset((await quick('tasks?state=all&search=task')).body, {
      total: 5000,
      pages: 100,
    })
    assert.containSubset((await quick('tasks?state=all&page=100&sort=oldest')).body, {
      total: 5000,
    })
    const { body } = await quick('board')
    assert.containSubset(body, { total: 5000, hidden: 2480, lastHidden: 4960 })
  })
})
