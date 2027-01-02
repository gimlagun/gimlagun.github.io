import { describe, expect, it } from 'vitest'
import { defaultRoutines } from './defaultRoutines'
import { exerciseCatalogById } from './exercises'
import { libraryPlans } from './libraryPlans'
import type { SportHub } from './sportHubs/model'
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
      'jump-power',
      'jump-and-land',
    ])
    expect(sportPageById('padel-and-tennis')?.plans.map(({ id }) => id)).toEqual([
      'padel-and-tennis',
    ])
  })

  it('adds real routines for anyone, which keep no sport of their own', () => {
    for (const id of sportPageIds) {
      const page = sportPageById(id)
      const ids = page?.hub?.alsoUseful ?? []
      expect(page?.alsoUseful.map((routine) => routine.id)).toEqual(ids)
      for (const { id: usefulId, sports } of page?.alsoUseful ?? []) {
        expect(sports, usefulId).toEqual([])
      }
    }
    expect(sportPageById('padel-and-tennis')?.alsoUseful).toHaveLength(5)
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

  const hubs = sportPageIds.flatMap((id) => {
    const page = sportPageById(id)
    return page?.hub ? [{ page, hub: page.hub }] : []
  })
  const linksOf = (hub: SportHub) =>
    [...hub.stages, ...hub.qualities, ...hub.questions, hub.mobilityTraining].flatMap(
      (part) => part?.links ?? [],
    )

  it('leads from every quality of a hub to exercises and to a routine for the sport, or for anyone', () => {
    expect(hubs.map(({ page }) => page.id)).toEqual(
      expect.arrayContaining(['running', 'skiing', 'padel-and-tennis']),
    )
    for (const { page, hub } of hubs) {
      expect(hub.qualities.length, page.id).toBeGreaterThanOrEqual(3)
      expect(hub.qualities.length, page.id).toBeLessThanOrEqual(5)
      for (const { name, exerciseIds, links } of hub.qualities) {
        expect(links.length, name.en).toBeGreaterThan(0)
        expect(exerciseIds.length, name.en).toBeGreaterThan(0)
        for (const id of exerciseIds) expect(exerciseCatalogById.has(id), id).toBe(true)
      }
      for (const id of hub.mobilityTraining?.exerciseIds ?? []) {
        expect(exerciseCatalogById.has(id), id).toBe(true)
      }
      for (const link of linksOf(hub)) {
        if (link.to === 'generator') continue
        if (link.to === 'plan') {
          expect(page.plans.map(({ id }) => id)).toContain(link.id)
          continue
        }
        const routine = defaultRoutines.find(({ id }) => id === link.id)
        if (!routine) throw new Error(`No routine ${link.id}`)
        const isGeneral = routine.sports.length === 0
        expect(isGeneral || page.routines.includes(routine), link.id).toBe(true)
      }
    }
  })

  it('names real plans and routines, and real sources, in the texts of a hub', () => {
    const names = new Set(
      [...libraryPlans, ...defaultRoutines].flatMap(({ name }) => Object.values(name)),
    )
    for (const { hub } of hubs) {
      for (const [, name] of JSON.stringify(hub).matchAll(/[“«](.*?)[”»]/g)) {
        expect(names).toContain(name)
      }
      const cited = new Set(hub.known.flatMap(({ sources }) => sources))
      expect([...cited].sort((a, b) => a - b)).toEqual(hub.sources.map((_, index) => index + 1))
    }
  })

  it('leaves two days between strength with jumps and leg endurance, and one around the sport', () => {
    for (const { hub } of hubs) {
      for (const { days } of hub.weeks) {
        // The week comes round again.
        const next = (index: number) => days[(index + 1) % days.length]
        days.forEach((day, index) => {
          const pair = [day, next(index)]
          if (pair.includes('strength')) expect(pair).not.toContain('sport')
          if (day === 'strength') expect(next(index + 1)).not.toBe('endurance')
          if (day === 'endurance') expect(next(index + 1)).not.toBe('strength')
        })
      }
    }
  })
})
