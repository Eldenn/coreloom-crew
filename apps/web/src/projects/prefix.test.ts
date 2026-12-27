import { describe, expect, it } from 'vitest'
import { suggestPrefix } from './prefix'

describe('suggestPrefix', () => {
  it.each([
    ['Coreloom Crew', 'CC'],
    ['Oratoria', 'ORAT'],
    ['Épargne à long terme', 'EALT'],
    ['2024 budget maison', 'BM'],
    ['un-deux trois_quatre cinq', 'UDTQ'],
    ['', ''],
  ])('makes %s into %s', (name, prefix) => {
    expect(suggestPrefix(name)).toBe(prefix)
  })
})
