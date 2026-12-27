import { expect, test } from 'vitest'
import { addCriterion, changeCriterion, removeCriterion } from './criteria-changes'

const fast = { text: 'Fast', checked: false }
const safe = { text: 'Safe', checked: false }

test('makes each change on what the one before left', () => {
  // Asked one after the other, on a list that still showed "Fast" then "Safe".
  const changes = [
    removeCriterion(0, fast),
    changeCriterion(1, safe, { checked: true }),
    changeCriterion(1, safe, { text: 'Very safe' }),
    addCriterion('Tested'),
  ]
  expect(changes.reduce((criteria, change) => change(criteria), [fast, safe])).toEqual([
    { text: 'Very safe', checked: true },
    { text: 'Tested', checked: false },
  ])
})

test('leaves the list alone when what it pointed at is gone, or was just added', () => {
  expect(removeCriterion(1, safe)([fast])).toEqual([fast])
  expect(changeCriterion(1, safe, { checked: true })([fast])).toEqual([fast])
  expect(addCriterion('Fast')([fast])).toEqual([fast])
})
