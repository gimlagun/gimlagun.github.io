// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { matchesFacet, matchesQuery, toggleSelection } from './filter'

describe('matchesQuery', () => {
  it('matches every word in any order', () => {
    expect(matchesQuery('press banca', ['Bench press', 'Press de banca'])).toBe(true)
    expect(matchesQuery('banca press', ['Bench press', 'Press de banca'])).toBe(true)
  })

  it('requires every word to appear somewhere', () => {
    expect(matchesQuery('bench squat', ['Bench press'])).toBe(false)
  })

  it('does not restrict an empty query', () => {
    expect(matchesQuery('   ', ['anything'])).toBe(true)
  })
})

describe('matchesFacet', () => {
  it('does not restrict an empty selection', () => {
    expect(matchesFacet([], ['strength'])).toBe(true)
  })

  it('matches any selected value of the facet', () => {
    expect(matchesFacet(['strength', 'core'], ['core'])).toBe(true)
    expect(matchesFacet(['strength', 'core'], ['mobility'])).toBe(false)
  })
})

describe('toggleSelection', () => {
  it('adds missing values and removes present ones', () => {
    expect(toggleSelection([], 'a')).toEqual(['a'])
    expect(toggleSelection(['a', 'b'], 'a')).toEqual(['b'])
  })
})
