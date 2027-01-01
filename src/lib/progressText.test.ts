import { describe, expect, it } from 'vitest'
import { equalSets } from './progressText'

describe('equalSets', () => {
  const set = (value: number | null, weightKg: number | null = null) => ({ value, weightKg })

  it('joins the sets in a row that are the same', () => {
    expect(equalSets([set(6, 65), set(6, 65), set(5, 65), set(6, 65)])).toEqual([
      { set: set(6, 65), count: 2 },
      { set: set(5, 65), count: 1 },
      { set: set(6, 65), count: 1 },
    ])
  })

  it('keeps another weight apart, and none from zero', () => {
    expect(equalSets([set(6, 60), set(6, 62.5), set(6, null), set(6, 0)])).toHaveLength(4)
    expect(equalSets([])).toEqual([])
  })
})
