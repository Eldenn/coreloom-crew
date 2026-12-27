import { describe, expect, it } from 'vitest'
import { findMove } from './find-move'

/** "ab|c" is a column 0 with a and b, then a column 1 with c. */
const cards = (text: string) =>
  text
    .split('|')
    .flatMap((column, index) => [...column].map((id) => ({ id, columnId: String(index) })))

describe('findMove', () => {
  it.each([
    ['abc', 'abc', undefined],
    ['abcd', 'bcda', { id: 'a', columnId: '0', above: 'd' }],
    ['abcd', 'dabc', { id: 'd', columnId: '0', above: null }],
    ['abcd', 'acbd', { id: 'c', columnId: '0', above: 'a' }],
    ['abcde', 'acdbe', { id: 'b', columnId: '0', above: 'd' }],
    ['ab|cd', 'a|cbd', { id: 'b', columnId: '1', above: 'c' }],
    ['ab|', 'b|a', { id: 'a', columnId: '1', above: null }],
    ['a|bc', 'ab|c', { id: 'b', columnId: '0', above: 'a' }],
  ])('from %s to %s', (before, after, move) => {
    expect(findMove(cards(before), cards(after))).toEqual(move)
  })
})
