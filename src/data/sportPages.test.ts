import { describe, expect, it } from 'vitest'
import { sportPageById } from './sportPages'
import { sportPageIds, sportPagePath, sportsWithRoutines } from './sportsWithRoutines'

describe('sport pages', () => {
  it('has plans and routines on every page, all for its sports', () => {
    for (const id of sportPageIds) {
      const page = sportPageById(id)
      if (!page) throw new Error(`No page ${id}`)
      expect(page.plans.length, id).toBeGreaterThan(0)
      expect(page.routines.length, id).toBeGreaterThan(1)
      for (const { sports } of page.routines) {
        expect(sports.some((sport) => page.sports.includes(sport))).toBe(true)
      }
    }
  })

  it('starts with the routines written only for the sport', () => {
    expect(sportPageById('skiing')?.routines[0]?.sports).toEqual(['skiing'])
    expect(sportPageById('padel-and-tennis')?.routines.map(({ id }) => id)).toEqual([
      'racket-strength',
      'racket-strength-home',
      'all-sports-strength',
    ])
    expect(sportPageById('padel-and-tennis')?.plans.map(({ id }) => id)).toEqual([
      'padel-and-tennis',
    ])
  })

  it('finds the page of a sport, and none for those without one', () => {
    expect(sportPagePath('padel')).toBe('/sports/padel-and-tennis')
    expect(sportsWithRoutines.filter((sport) => !sportPagePath(sport))).toEqual([
      'rowing',
      'martial-arts',
      'yoga',
    ])
    expect(sportPageById('chess')).toBeUndefined()
  })
})
