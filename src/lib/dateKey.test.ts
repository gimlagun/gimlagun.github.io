import { describe, expect, it } from 'vitest'
import { isDateKey } from './dateKey'

describe('isDateKey', () => {
  it('accepts real days, leap days included', () => {
    expect(isDateKey('2026-12-24')).toBe(true)
    expect(isDateKey('2028-02-29')).toBe(true)
    expect(isDateKey('2000-02-29')).toBe(true)
    expect(isDateKey('2026-04-30')).toBe(true)
  })

  it('refuses days that do not exist or are not keys', () => {
    for (const value of ['2026-13-01', '2026-02-31', '2026-02-29', '1900-02-29', '2026-04-31']) {
      expect(isDateKey(value)).toBe(false)
    }
    for (const value of ['2026-00-10', '2026-01-00', '2026-1-1', 'yesterday', '', 5, null]) {
      expect(isDateKey(value)).toBe(false)
    }
  })
})
