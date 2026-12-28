import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import Project from '#app/projects/models/project'
import { Browser } from '#tests/browser'
import { logto } from '#tests/logto'

async function withTasks(name: string, titles: string[]) {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  await browser.call('POST', '/api/projects', { name: 'Crew', prefix: 'CREW' })
  const { id } = await Project.query().orderBy('id', 'desc').firstOrFail()
  const tasks = `/api/projects/${id}/tasks`
  for (const title of titles) await browser.call('POST', tasks, { title })
  return { browser, path: `${tasks}/1` }
}

test.group('The history of a task', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('says who changed what, from the newest', async ({ assert }) => {
    const { browser, path } = await withTasks('ada', ['First', 'Second'])
    let version = 0
    const change = async (method: string, rest: string, body: object) => {
      version += 1
      const { status } = await browser.call(method, `${path}${rest}`, { version, ...body })
      assert.equal(status, 200)
    }
    const links = [{ url: 'https://example.com', label: 'Plan' }]
    await change('PATCH', '', { title: 'Renamed', description: 'Why', priority: 'high' })
    await change('PATCH', '', { labels: ['bug'], links })
    await change('PUT', '/criteria', { criteria: [{ text: 'It works', checked: false }] })
    await change('PUT', '/dependencies', { requires: [2] })
    await change('POST', '/move', { state: 'ready' })
    // Another place in the same column, and nothing new: not worth a line.
    await change('POST', '/move', { state: 'ready', after: null })
    await change('PATCH', '', { title: 'Renamed' })

    const { body } = await browser.call('GET', `${path}/events`)
    assert.containSubset(body, {
      total: 9,
      events: [{ author: { name: 'ada' }, platform: null }, ...[{}, {}, {}, {}, {}, {}, {}, {}]],
    })
    const changes = [
      { type: 'state', before: 'draft', after: 'ready' },
      { type: 'requires', before: [], after: [{ number: 2, title: 'Second' }] },
      { type: 'criteria', before: [], after: [{ text: 'It works', checked: false }] },
      { type: 'links', before: [], after: links },
      { type: 'labels', before: [], after: ['bug'] },
      { type: 'priority', before: 'normal', after: 'high' },
      // Its text is kept, not sent.
      { type: 'description', before: null, after: null },
      { type: 'title', before: 'First', after: 'Renamed' },
      { type: 'created' },
    ]
    assert.containSubset(body, { events: changes.map((one) => ({ change: one })) })
    assert.containSubset((await browser.call('GET', `${path}/events?last=1`)).body, {
      total: 9,
      events: [{ change: { type: 'state' } }],
    })
  })

  test('keeps nothing of a change that was refused', async ({ assert }) => {
    const { browser, path } = await withTasks('ada', ['First'])
    await browser.call('POST', `${path}/move`, { version: 1, state: 'ready' })
    await browser.call('PATCH', path, { version: 9, title: 'Late' })
    assert.containSubset((await browser.call('GET', `${path}/events`)).body, { total: 1 })
  })

  test('does not exist for anyone else', async ({ assert }) => {
    const { path } = await withTasks('ada', ['First'])
    const { browser: grace } = await withTasks('grace', ['Other'])
    assert.equal((await grace.call('GET', `${path}/events`)).status, 404)
  })
})
