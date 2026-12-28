import { expect, test } from 'vitest'
import { MESSAGES } from '@/messages'
import { describeChange } from './describe-change'

const t = MESSAGES.en.tasks
const criterion = (text: string, checked = false) => ({ text, checked })

test('says what happened to the criteria', () => {
  const says = (before: ReturnType<typeof criterion>[], after: ReturnType<typeof criterion>[]) =>
    describeChange({ type: 'criteria', before, after }, t)
  expect(says([criterion('Fast')], [criterion('Fast', true)])).toEqual(['checked “Fast”'])
  expect(says([criterion('Fast', true)], [criterion('Fast')])).toEqual(['unchecked “Fast”'])
  expect(says([criterion('Fast')], [criterion('Quick')])).toEqual([
    'changed the criterion “Fast” to “Quick”',
  ])
  expect(says([criterion('Fast'), criterion('Safe')], [criterion('Quick')])).toEqual([
    'removed the criterion “Fast”',
    'removed the criterion “Safe”',
    'added the criterion “Quick”',
  ])
})

test('says what joined and left the other lists', () => {
  expect(describeChange({ type: 'labels', before: ['old'], after: ['bug', 'web'] }, t)).toEqual([
    'removed the label old',
    'added the labels bug, web',
  ])
  expect(
    describeChange({ type: 'links', before: [], after: [{ url: 'https://a.b', label: null }] }, t),
  ).toEqual(['added the link “https://a.b”'])
  expect(
    describeChange({ type: 'issue', before: null, after: { platform: 'gitlab', number: 3 } }, t),
  ).toEqual(['created the issue GitLab #3'])
})
