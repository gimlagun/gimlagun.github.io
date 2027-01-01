import { describe, expect, it } from 'vitest'
import { defaultRoutines, libraryRoutine } from './defaultRoutines'
import { libraryPlans } from './libraryPlans'
import { plansWithRoutine, similarRoutines } from './relatedRoutines'

function similarTo(id: string): string[] {
  const routine = libraryRoutine(id)
  if (!routine) throw new Error(`No routine ${id}`)
  return similarRoutines(routine).map((item) => item.id)
}

describe('related routines', () => {
  it('gives every routine four others, each for a level of its own', () => {
    for (const routine of defaultRoutines) {
      const similar = similarRoutines(routine)
      expect(new Set(similar).size, routine.id).toBe(4)
      expect(similar, routine.id).not.toContain(routine)
      for (const { id, levels } of similar) {
        expect(
          levels.some((level) => routine.levels.includes(level)),
          `${routine.id} and ${id}`,
        ).toBe(true)
      }
    }
  })

  it('starts with the other day of a pair', () => {
    expect(similarTo('full-body-a')[0]).toBe('full-body-b')
    expect(similarTo('strength-5x5-b')[0]).toBe('strength-5x5-a')
  })

  it('offers the version for home of a sport routine, and the other way round', () => {
    for (const { id } of defaultRoutines) {
      if (!libraryRoutine(`${id}-home`)) continue
      expect(similarTo(id)).toContain(`${id}-home`)
      expect(similarTo(`${id}-home`)).toContain(id)
    }
  })

  it('never offers the tests as another workout', () => {
    for (const { id } of defaultRoutines) expect(similarTo(id)).not.toContain('physical-tests')
  })

  it('finds the plans of a routine', () => {
    expect(plansWithRoutine('full-body-a').map(({ id }) => id)).toEqual(['beginner-full-body'])
    expect(plansWithRoutine('strength-express')).toEqual([])
    for (const plan of libraryPlans) {
      for (const id of plan.rotation) expect(plansWithRoutine(id)).toContain(plan)
    }
  })
})
