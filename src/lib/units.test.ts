// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { toDisplayWeight, toKilograms } from './units'

describe('weight units', () => {
  it('keeps kilograms unchanged', () => {
    expect(toDisplayWeight(40, 'kg')).toBe(40)
    expect(toKilograms(40, 'kg')).toBe(40)
  })

  it('converts kilograms to pounds for display', () => {
    expect(toDisplayWeight(40, 'lb')).toBe(88.2)
    expect(toDisplayWeight(null, 'lb')).toBeNull()
  })

  it('round-trips through pounds', () => {
    const pounds = toDisplayWeight(40, 'lb')
    expect(toKilograms(pounds, 'lb')).toBeCloseTo(40, 1)
  })
})
