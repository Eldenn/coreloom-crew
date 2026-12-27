import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import Project from '#app/projects/models/project'
import Task from '#app/tasks/models/task'
import { Browser } from '#tests/browser'
import { logto } from '#tests/logto'

async function signedIn(name: string): Promise<Browser> {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  return browser
}

/** Someone, with a project. Returns the address of its tasks. */
async function withProject(name = 'ada') {
  const browser = await signedIn(name)
  await browser.call('POST', '/api/projects', { name: 'Crew', prefix: 'CREW' })
  const { id } = await Project.query().orderBy('id', 'desc').firstOrFail()
  return { browser, tasks: `/api/projects/${id}/tasks` }
}

const WRITTEN = {
  number: 1,
  title: 'Sign in',
  description: null,
  state: 'draft',
  priority: 'normal',
  version: 1,
  labels: [],
  blocked: false,
  links: [],
  criteria: [],
  requires: [],
  requiredBy: [],
  issue: null,
}

test.group('Tasks', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('are created, changed and deleted', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    assert.deepEqual((await browser.call('GET', tasks)).body, { tasks: [], total: 0, pages: 1 })

    const created = await browser.call('POST', tasks, { title: ' Sign in ' })
    assert.deepEqual(created, { status: 201, body: { task: WRITTEN } })
    const full = {
      title: 'Sign out',
      description: '**Now**',
      priority: 'high',
      criteria: ['It works'],
    }
    assert.containSubset((await browser.call('POST', tasks, full)).body, {
      task: { ...full, number: 2, criteria: [{ text: 'It works', checked: false }] },
    })

    const changes = { version: 1, title: 'Sign in again', priority: 'urgent', state: 'done' }
    const changed = await browser.call('PATCH', `${tasks}/1`, changes)
    const task = { ...WRITTEN, title: 'Sign in again', priority: 'urgent', version: 2 }
    assert.deepEqual(changed.body, { task })
    assert.deepEqual((await browser.call('GET', `${tasks}/1`)).body, { task })
    assert.deepEqual((await browser.call('GET', tasks)).body, {
      tasks: [
        {
          number: 2,
          title: 'Sign out',
          state: 'draft',
          priority: 'high',
          position: 2,
          version: 1,
          labels: [],
          blocked: false,
          criteria: { total: 1, checked: 0 },
        },
        {
          number: 1,
          title: 'Sign in again',
          state: 'draft',
          priority: 'urgent',
          position: 1,
          version: 2,
          labels: [],
          blocked: false,
          criteria: { total: 0, checked: 0 },
        },
      ],
      total: 2,
      pages: 1,
    })

    assert.equal((await browser.call('DELETE', `${tasks}/1`)).status, 204)
    assert.equal((await browser.call('GET', `${tasks}/1`)).status, 404)
  })

  test('never get the number of another one', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    const titles = Array.from({ length: 8 }, (_, index) => `Task ${index}`)
    const answers = await Promise.all(titles.map((title) => browser.call('POST', tasks, { title })))
    assert.deepEqual(new Set(answers.map(({ status }) => status)), new Set([201]))
    const numbers = (await Task.query().orderBy('number')).map(({ number }) => number)
    assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8])

    await browser.call('DELETE', `${tasks}/8`)
    const { body } = await browser.call('POST', tasks, { title: 'After' })
    assert.containSubset(body, { task: { number: 9 } })
  })

  test('move freely, but not without what a state asks', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    await browser.call('POST', tasks, { title: 'Sign in' })
    const move = (version: number, state: string) =>
      browser.call('POST', `${tasks}/1/move`, { version, state })
    const criteria = (version: number, ...list: [string, boolean][]) =>
      browser.call('PUT', `${tasks}/1/criteria`, {
        version,
        criteria: list.map(([text, checked]) => ({ text, checked })),
      })

    const early = await move(1, 'ready')
    assert.equal(early.status, 422)
    assert.containSubset(early.body, { code: 'criteria_required' })

    assert.containSubset((await criteria(1, ['B', false], ['A', true])).body, {
      task: {
        version: 2,
        criteria: [
          { text: 'B', checked: false },
          { text: 'A', checked: true },
        ],
      },
    })
    assert.containSubset((await move(2, 'ready')).body, { task: { state: 'ready', version: 3 } })
    assert.containSubset((await criteria(3)).body, { code: 'criteria_required' })

    const unfinished = await move(3, 'done')
    assert.equal(unfinished.status, 422)
    assert.containSubset(unfinished.body, { code: 'criteria_unchecked' })
    await criteria(3, ['B', true], ['A', true])
    assert.containSubset((await move(4, 'done')).body, { task: { state: 'done', version: 5 } })
    const undone = await criteria(5, ['B', false], ['A', true])
    assert.containSubset(undone.body, { code: 'criteria_unchecked' })
    // What was refused left nothing behind.
    assert.containSubset((await browser.call('GET', `${tasks}/1`)).body, {
      task: { version: 5, criteria: [{ checked: true }, { checked: true }] },
    })

    for (const [version, state] of [
      [5, 'draft'],
      [6, 'canceled'],
      [7, 'in_review'],
      [8, 'in_progress'],
    ] as const) {
      assert.equal((await move(version, state)).status, 200, state)
    }
  })

  test('keep the order people give them', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    for (const title of ['A', 'B', 'C', 'D']) await browser.call('POST', tasks, { title })
    const move = async (number: number, state: string, after?: number | null) => {
      const { version } = await Task.findByOrFail('number', number)
      return browser.call('POST', `${tasks}/${number}/move`, { version, state, after })
    }
    const column = async (state: string) =>
      (await Task.query().where({ state }).orderBy('position')).map(({ title }) => title).join('')

    await move(4, 'draft', 1)
    assert.equal(await column('draft'), 'ADBC')
    await move(3, 'draft', null)
    assert.equal(await column('draft'), 'CADB')
    await move(3, 'draft', 2)
    assert.equal(await column('draft'), 'ADBC')
    await move(4, 'in_review', null)
    await move(1, 'in_review', 4)
    await move(2, 'in_review', 4)
    assert.equal(await column('in_review'), 'DBA')
    assert.equal(await column('draft'), 'C')
    // Without a place, at the end.
    await move(3, 'in_review')
    assert.equal(await column('in_review'), 'DBAC')

    // Until no number is left between the first two.
    for (let turn = 0; turn < 60; turn++) {
      const [, , third] = await Task.query().where('state', 'in_review').orderBy('position')
      assert.equal((await move(third?.number ?? 0, 'in_review', 4)).status, 200)
    }
    assert.match(await column('in_review'), /^D[ABC]{3}$/)
    const positions = (await Task.all()).map(({ position }) => position)
    assert.lengthOf(new Set(positions), 4)

    assert.containSubset((await move(1, 'draft', 4)).body, { code: 'stale' })
    assert.containSubset((await move(1, 'in_review', 1)).body, { code: 'stale' })
    assert.equal((await move(1, 'draft', 0)).status, 422)
    const all = await Task.query().orderBy('number')
    const moves = await Promise.all(all.map(({ number }) => move(number, 'draft', null)))
    assert.deepEqual(new Set(moves.map(({ status }) => status)), new Set([200]))
    assert.lengthOf(await column('draft'), 4)
  })

  test('refuse a change made on what someone else has changed', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    await browser.call('POST', tasks, { title: 'Sign in' })
    const both = await Promise.all(
      ['One', 'Two'].map((title) => browser.call('PATCH', `${tasks}/1`, { version: 1, title })),
    )
    assert.deepEqual(both.map(({ status }) => status).sort(), [200, 409])
    for (const [method, path, body] of [
      ['PATCH', '', { title: 'Late' }],
      ['POST', '/move', { state: 'canceled' }],
      ['PUT', '/criteria', { criteria: [] }],
    ] as const) {
      const late = await browser.call(method, `${tasks}/1${path}`, { version: 1, ...body })
      assert.equal(late.status, 409)
      assert.containSubset(late.body, { code: 'stale' })
    }
  })

  test('refuse what makes no sense', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    for (const wrong of [
      { title: ' ' },
      { title: 'x'.repeat(256) },
      { priority: 'now' },
      { criteria: [' '] },
      { criteria: Array.from({ length: 51 }, () => 'x') },
      { description: 'x'.repeat(65_537) },
    ]) {
      const { status } = await browser.call('POST', tasks, { title: 'Sign in', ...wrong })
      assert.equal(status, 422, JSON.stringify(wrong).slice(0, 80))
    }
    await browser.call('POST', tasks, { title: 'Sign in' })
    for (const [method, path, body] of [
      ['PATCH', '', { title: 'No version' }],
      ['POST', '/move', { version: 1, state: 'blocked' }],
      ['PUT', '/criteria', { version: 1, criteria: [{ text: 'A', checked: 'yes' }] }],
    ] as const) {
      assert.equal((await browser.call(method, `${tasks}/1${path}`, body)).status, 422)
    }
    assert.equal((await browser.call('GET', `${tasks}/zero`)).status, 404)
  })

  test('do not exist for someone else, nor for visitors', async ({ assert }) => {
    const { browser, tasks } = await withProject()
    await browser.call('POST', tasks, { title: 'Sign in' })
    const { browser: grace, tasks: hers } = await withProject('grace')
    for (const [method, path, body] of [
      ['GET', '', undefined],
      ['POST', '', { title: 'Mine' }],
      ['GET', '/1', undefined],
      ['PATCH', '/1', { version: 1, title: 'Mine' }],
      ['POST', '/1/move', { version: 1, state: 'canceled' }],
      ['PUT', '/1/criteria', { version: 1, criteria: [] }],
      ['DELETE', '/1', undefined],
    ] as const) {
      assert.equal((await grace.call(method, `${tasks}${path}`, body)).status, 404)
      assert.equal((await new Browser().call(method, `${tasks}${path}`, body)).status, 401)
    }
    assert.equal((await grace.call('GET', `${hers}/1`)).status, 404)
    assert.containSubset((await browser.call('GET', `${tasks}/1`)).body, { task: WRITTEN })
  })
})
