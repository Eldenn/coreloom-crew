import { test } from '@japa/runner'
import { changesFor, mergeIssue } from '#app/sync/services/merge-issue'

const TEXTS = { title: 'Sign in', description: null, labels: ['bug', 'web'] }
const TASK = { ...TEXTS, state: 'in_review' as const }
const KNOWN = { ...TEXTS, open: true }
const ISSUE = { ...TEXTS, number: 1, url: '', open: true, dropped: false, comments: 0 }

test.group('An issue and its task', () => {
  test('have nothing to say when nothing changed', ({ assert }) => {
    assert.deepEqual(mergeIssue(TASK, KNOWN, ISSUE), {})
    assert.deepEqual(changesFor(TASK, KNOWN), {})
  })

  test('each keep what the other did not change', ({ assert }) => {
    const task = { ...TASK, title: 'Changed here' }
    const issue = { ...ISSUE, description: 'Changed there' }
    assert.deepEqual(mergeIssue(task, KNOWN, issue), { description: 'Changed there' })
    assert.deepEqual(changesFor(task, KNOWN), { title: 'Changed here' })
  })

  test('each add and remove their own labels', ({ assert }) => {
    const task = { ...TASK, labels: ['bug', 'here', 'web'] }
    const issue = { ...ISSUE, labels: ['bug', 'there'] }
    assert.deepEqual(mergeIssue(task, KNOWN, issue), { labels: ['bug', 'here', 'there'] })
    assert.deepEqual(changesFor(task, KNOWN), { labels: ['bug', 'here', 'web'] })
    // Already done on this side.
    assert.deepEqual(
      mergeIssue({ ...TASK, labels: ['bug'] }, KNOWN, { ...ISSUE, labels: ['bug'] }),
      {},
    )
  })

  test('agree on the platform when both changed', ({ assert }) => {
    const issue = { ...ISSUE, title: 'There' }
    assert.deepEqual(mergeIssue({ ...TASK, title: 'Here' }, KNOWN, issue), { title: 'There' })
  })

  test('open and close together', ({ assert }) => {
    const closed = { ...ISSUE, open: false }
    assert.deepEqual(mergeIssue(TASK, KNOWN, closed), { state: 'done' })
    assert.deepEqual(mergeIssue(TASK, KNOWN, { ...closed, dropped: true }), { state: 'canceled' })
    // Already closed here, for another reason: people know better.
    assert.deepEqual(mergeIssue({ ...TASK, state: 'canceled' }, KNOWN, closed), {})
    const reopened = mergeIssue({ ...TASK, state: 'done' }, { ...KNOWN, open: false }, ISSUE)
    assert.deepEqual(reopened, { state: 'draft' })

    assert.deepEqual(changesFor({ ...TASK, state: 'done' }, KNOWN), { open: false, dropped: false })
    assert.deepEqual(changesFor({ ...TASK, state: 'canceled' }, KNOWN), {
      open: false,
      dropped: true,
    })
    assert.deepEqual(changesFor(TASK, { ...KNOWN, open: false }), {
      open: true,
      dropped: false,
    })
    assert.deepEqual(changesFor({ ...TASK, state: 'ready' }, KNOWN), {})
  })
})
