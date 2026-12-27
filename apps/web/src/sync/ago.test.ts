import { describe, expect, it } from 'vitest'
import { ago } from './ago'

describe('ago', () => {
  const NOW = Date.parse('2026-12-27T12:00:00Z')
  it.each([
    ['2026-12-27T12:00:05Z', 'now'],
    ['2026-12-27T11:59:20Z', 'now'],
    ['2026-12-27T11:58:10Z', '1 minute ago'],
    ['2026-12-27T09:30:00Z', '2 hours ago'],
    ['2026-12-20T12:00:00Z', '7 days ago'],
  ])('says %s is %s', (date, text) => {
    expect(ago(date, NOW, 'en')).toBe(text)
  })

  it('speaks French', () => {
    expect(ago('2026-12-27T11:55:00Z', NOW, 'fr')).toBe('il y a 5 minutes')
  })
})
