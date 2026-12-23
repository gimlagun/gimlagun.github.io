// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createSearchText,
  matchesEquipment,
  matchesFacet,
  searchItems,
  toggleSelection,
} from './filter'

function search(query: string, items: string[]): string[] {
  return searchItems(items, query, (item) => createSearchText([item]))
}

describe('searchItems', () => {
  it('matches every word in any order', () => {
    expect(search('banca press', ['Press de banca', 'Sentadilla'])).toEqual(['Press de banca'])
    expect(search('bench squat', ['Bench press'])).toEqual([])
  })

  it('does not restrict an empty query', () => {
    expect(search('   ', ['a', 'b'])).toEqual(['a', 'b'])
  })

  it('ignores hyphens, spaces and accents', () => {
    expect(search('pushup', ['Push-up', 'Squat'])).toEqual(['Push-up'])
    expect(search('push-up', ['Push up', 'Squat'])).toEqual(['Push up'])
    expect(search('push up', ['Push-up', 'Squat'])).toEqual(['Push-up'])
    expect(search('push-up', ['Pushup', 'Squat'])).toEqual(['Pushup'])
    expect(search('bulgara', ['Sentadilla búlgara'])).toEqual(['Sentadilla búlgara'])
  })

  it('tolerates one missing, extra, wrong or swapped letter', () => {
    for (const query of ['dumbell', 'dumbbbell', 'dunbbell', 'dubmbell', 'dumbel']) {
      expect(search(query, ['Dumbbell press', 'Back squat'])).toEqual(['Dumbbell press'])
    }
    expect(search('pushups', ['Push-up'])).toEqual(['Push-up'])
  })

  it('keeps short words and correct queries strict', () => {
    expect(search('curl', ['Card'])).toEqual([])
    expect(search('rwo', ['Row'])).toEqual([])
    expect(search('bench', ['Bench press', 'Beach run'])).toEqual(['Bench press'])
  })

  it('does not match across the middle of two words', () => {
    expect(search('ropes', ['Drop especially'])).toEqual([])
  })
})

describe('matchesEquipment', () => {
  it('needs everything required, with bodyweight always available', () => {
    expect(matchesEquipment([], ['barbell'])).toBe(true)
    expect(matchesEquipment(['bodyweight'], ['bodyweight', 'machine'])).toBe(false)
    expect(matchesEquipment(['barbell'], ['barbell', 'bench'])).toBe(false)
    expect(matchesEquipment(['barbell', 'bench'], ['barbell', 'bench', 'bodyweight'])).toBe(true)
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
