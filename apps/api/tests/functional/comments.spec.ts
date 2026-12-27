import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import TaskComment from '#app/comments/models/task-comment'
import Project from '#app/projects/models/project'
import { Browser } from '#tests/browser'
import { logto } from '#tests/logto'

async function signedIn(name: string): Promise<Browser> {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  return browser
}

/** Someone with one task, and where its comments are. */
async function withTask(name: string) {
  const browser = await signedIn(name)
  await browser.call('POST', '/api/projects', { name: 'App', prefix: 'APP' })
  const { id } = await Project.query().orderBy('id', 'desc').firstOrFail()
  await browser.call('POST', `/api/projects/${id}/tasks`, { title: 'First' })
  return { browser, path: `/api/projects/${id}/tasks/1/comments` }
}

test.group('Comments', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('are written, edited and deleted by their author', async ({ assert }) => {
    const { browser: ada, path } = await withTask('ada')
    const { status, body } = await ada.call('POST', path, { text: '  One\r\n**two**  ' })
    assert.equal(status, 201)
    assert.containSubset(body, {
      comment: {
        id: 1,
        author: 'ada',
        mine: true,
        text: 'One\n**two**',
        editedAt: null,
        url: null,
      },
    })
    const { id } = await TaskComment.firstOrFail()
    assert.containSubset((await ada.call('PATCH', `${path}/${id}`, { text: 'Same' })).body, {
      comment: { text: 'Same' },
    })
    const { body: list } = await ada.call('GET', path)
    assert.containSubset(list, { total: 1, comments: [{ text: 'Same' }] })
    assert.notInclude(JSON.stringify(list), '"editedAt":null')
    assert.equal((await ada.call('DELETE', `${path}/${id}`)).status, 204)
    assert.deepEqual((await ada.call('GET', path)).body, { comments: [], total: 0 })
    assert.equal((await ada.call('DELETE', `${path}/${id}`)).status, 404)
  })

  test('say something, but not a whole book', async ({ assert }) => {
    const { browser: ada, path } = await withTask('ada')
    for (const text of ['', '   ', 'a'.repeat(65_537), undefined]) {
      assert.equal((await ada.call('POST', path, { text })).status, 422)
    }
  })

  test('come from the last ones', async ({ assert }) => {
    const { browser: ada, path } = await withTask('ada')
    for (const text of ['One', 'Two', 'Three']) await ada.call('POST', path, { text })
    assert.containSubset((await ada.call('GET', `${path}?last=2`)).body, {
      total: 3,
      comments: [{ text: 'Two' }, { text: 'Three' }],
    })
  })

  test('do not exist for anyone else', async ({ assert }) => {
    const { browser: ada, path } = await withTask('ada')
    await ada.call('POST', path, { text: 'Hers' })
    const { id } = await TaskComment.firstOrFail()
    const { browser: grace, path: hers } = await withTask('grace')
    const text = 'No'
    for (const { status } of [
      await grace.call('GET', path),
      await grace.call('POST', path, { text }),
      await grace.call('PATCH', `${path}/${id}`, { text }),
      await grace.call('DELETE', `${path}/${id}`),
      await grace.call('PATCH', `${hers}/${id}`, { text }),
      await grace.call('DELETE', `${hers}/${id}`),
    ]) {
      assert.equal(status, 404)
    }
    assert.equal((await new Browser().call('GET', path)).status, 401)
  })
})
