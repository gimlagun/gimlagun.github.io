// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { defaultRoutines } from '@/data/defaultRoutines'
import {
  createSearchText,
  matchesEquipment,
  matchesFacet,
  rankItems,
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

describe('rankItems', () => {
  type Item = { name: string; purpose: string; description: string; tag?: string }
  const fields = (item: Item) => [
    createSearchText([item.name]),
    createSearchText([item.purpose]),
    createSearchText([item.description]),
  ]
  const order = (items: Item[], query: string) =>
    rankItems(items, query, fields).map(({ item }) => item.name)

  it('ranks the name, then the purpose, then the description', () => {
    const items: Item[] = [
      { name: 'Other', purpose: 'x', description: 'a knee drill' },
      { name: 'Second', purpose: 'for the knee', description: 'x' },
      { name: 'Knee care', purpose: 'x', description: 'x' },
    ]
    expect(rankItems(items, 'knee', fields).map(({ rank }) => rank)).toEqual([1, 2, 3])
    expect(order(items, 'knee')).toEqual(['Knee care', 'Second', 'Other'])
  })

  it('puts an exact name before a longer one, ignoring separators', () => {
    const items: Item[] = [
      { name: 'Push-up pyramid', purpose: '', description: '' },
      { name: 'Push-up', purpose: '', description: '' },
    ]
    const ranked = rankItems(items, 'push up', fields)
    expect(ranked.map(({ item }) => item.name)).toEqual(['Push-up', 'Push-up pyramid'])
    expect(ranked.map(({ rank }) => rank)).toEqual([0, 1])
  })

  it('combines words across name and purpose', () => {
    const items: Item[] = [{ name: 'Press', purpose: 'for the chest', description: '' }]
    expect(rankItems(items, 'press chest', fields)[0]?.rank).toBe(2)
  })

  it('keeps the order inside a rank and ranks a misspelled name first', () => {
    const items: Item[] = [
      { name: 'Alpha', purpose: '', description: 'bulgarian split' },
      { name: 'Bulgarian squat', purpose: '', description: '' },
    ]
    expect(order(items, 'bulgrian')).toEqual(['Bulgarian squat', 'Alpha'])
    expect(order(items, 'zz')).toEqual(['Alpha', 'Bulgarian squat'])
  })
})

describe('rankItems on the library', () => {
  const texts = new Map(
    defaultRoutines.map((routine) => [
      routine,
      [
        createSearchText(Object.values(routine.name)),
        createSearchText(Object.values(routine.purpose)),
        createSearchText(Object.values(routine.description)),
      ],
    ]),
  )
  const fields = (routine: (typeof defaultRoutines)[number]) => texts.get(routine) ?? []
  const everything = new Map(
    defaultRoutines.map((routine) => [
      routine,
      createSearchText(fields(routine).map((search) => search.text)),
    ]),
  )

  it(
    'shows a routine first when its exact name is the query, in every language',
    { timeout: 60_000 },
    () => {
      const shared: string[] = []
      for (const routine of defaultRoutines) {
        for (const name of Object.values(routine.name)) {
          const matching = searchItems(
            defaultRoutines,
            name,
            (item) => everything.get(item) ?? createSearchText([]),
          )
          const ranked = rankItems(matching, name, fields)
          const same = ranked.filter(({ rank }) => rank === 0).map(({ item }) => item.id)
          expect(same, `${routine.id}: ${name}`).toContain(routine.id)
          expect(ranked[0]?.rank, `${routine.id}: ${name}`).toBe(0)
          if (same.length > 1) {
            shared.push(`${name}: ${same.join(', ')}`)
          }
        }
      }
      // Routines that share a name in some language are all offered first.
      console.info(`Shared names: ${[...new Set(shared)].join(' | ') || 'none'}`)
    },
  )
})
