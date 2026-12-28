import { test } from '@japa/runner'
import { findChanges } from '#app/history/services/find-changes'

test.group('What changed in a task', () => {
  test('is only what differs', ({ assert }) => {
    const task = { title: 'One', description: null, state: 'draft' as const, labels: ['a'] }
    assert.deepEqual(findChanges(task, { ...task, labels: ['a'] }), [])
    assert.deepEqual(findChanges(task, { title: 'Two', description: 'Why' }), [
      { type: 'title', before: 'One', after: 'Two' },
      { type: 'description', before: null, after: 'Why' },
    ])
  })

  test('is what left a list, and what joined it', ({ assert }) => {
    const [one, two] = [
      { text: 'One', checked: false },
      { text: 'Two', checked: false },
    ]
    assert.deepEqual(
      findChanges({ criteria: [one, two] }, { criteria: [{ ...one, checked: true }, two, two] }),
      [{ type: 'criteria', before: [one], after: [{ text: 'One', checked: true }, two] }],
    )
    // The order alone is not worth a line.
    assert.deepEqual(findChanges({ criteria: [one, two] }, { criteria: [two, one] }), [])
    // Another task that was renamed is the same one.
    assert.deepEqual(
      findChanges(
        { requires: [{ number: 1, title: 'Old' }] },
        { requires: [{ number: 1, title: 'New' }] },
      ),
      [],
    )
  })
})
