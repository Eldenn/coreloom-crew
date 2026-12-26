import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import Project from '#app/projects/models/project'
import { Browser } from '#tests/browser'
import { logto } from '#tests/logto'

const CREW = { name: 'Coreloom Crew', prefix: 'CREW', description: 'Tasks' }

async function signedIn(name: string): Promise<Browser> {
  logto.person = { sub: name, name }
  const browser = new Browser()
  await browser.signIn()
  return browser
}

test.group('Projects', (group) => {
  group.each.setup(() => testUtils.db().truncate())

  test('are for people who signed in', async ({ assert }) => {
    const visitor = new Browser()
    for (const [method, path] of [
      ['GET', '/api/projects'],
      ['POST', '/api/projects'],
      ['DELETE', '/api/projects/1'],
    ] as const) {
      const { status, body } = await visitor.call(method, path)
      assert.equal(status, 401)
      assert.containSubset(body, { code: 'signed_out' })
    }
  })

  test('are created, changed and deleted', async ({ assert }) => {
    const ada = await signedIn('ada')
    assert.deepEqual((await ada.call('GET', '/api/projects')).body, { projects: [] })

    const created = await ada.call('POST', '/api/projects', { ...CREW, prefix: ' crew ' })
    assert.equal(created.status, 201)
    const { id } = await Project.firstOrFail()
    assert.deepEqual(created.body, { project: { id, ...CREW } })

    const path = `/api/projects/${id}`
    const changed = await ada.call('PATCH', path, { name: 'Crew', description: '', prefix: 'NEW' })
    assert.deepEqual(changed.body, { project: { id, ...CREW, name: 'Crew', description: null } })
    assert.deepEqual((await ada.call('GET', path)).body, changed.body)

    assert.equal((await ada.call('DELETE', path)).status, 204)
    assert.equal((await ada.call('GET', path)).status, 404)
  })

  test('keep one prefix each, for one person', async ({ assert }) => {
    const ada = await signedIn('ada')
    await ada.call('POST', '/api/projects', CREW)
    const again = await ada.call('POST', '/api/projects', { ...CREW, name: 'Other' })
    assert.equal(again.status, 409)
    assert.containSubset(again.body, { code: 'prefix_taken' })
    const grace = await signedIn('grace')
    assert.equal((await grace.call('POST', '/api/projects', CREW)).status, 201)
  })

  test('refuse what makes no sense', async ({ assert }) => {
    const ada = await signedIn('ada')
    for (const wrong of [
      { name: ' ' },
      { name: 'x'.repeat(81) },
      { prefix: 'C' },
      { prefix: '1CREW' },
      { prefix: 'CR-EW' },
      { prefix: 'CREWCREWCREW' },
      { description: 'x'.repeat(2001) },
    ]) {
      const { status } = await ada.call('POST', '/api/projects', { ...CREW, ...wrong })
      assert.equal(status, 422, JSON.stringify(wrong))
    }
    for (const id of ['0', 'abc', '99999999999']) {
      assert.equal((await ada.call('GET', `/api/projects/${id}`)).status, 404)
    }
  })

  test('do not exist for someone else', async ({ assert }) => {
    const ada = await signedIn('ada')
    await ada.call('POST', '/api/projects', CREW)
    const project = await Project.firstOrFail()
    const grace = await signedIn('grace')
    assert.deepEqual((await grace.call('GET', '/api/projects')).body, { projects: [] })
    const missing = await grace.call('GET', '/api/projects/999999')
    for (const [method, body] of [
      ['GET', undefined],
      ['PATCH', { name: 'Mine' }],
      ['DELETE', undefined],
    ] as const) {
      const answer = await grace.call(method, `/api/projects/${project.id}`, body)
      assert.deepEqual(answer, missing)
    }
    assert.equal((await project.refresh()).name, CREW.name)
  })
})
