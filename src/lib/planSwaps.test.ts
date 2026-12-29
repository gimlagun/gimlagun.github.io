import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { createBlock, createExercise, createFormat } from './blockHelpers'
import { addPlanEdit, applyPlanSwaps, undoPlanEdit } from './planSwaps'
import { compilePlanSource, type PlanSource } from './planSource'
import { catalogExerciseRef, type Routine } from './routines'

const source: PlanSource = {
  planSourceVersion: 1,
  name: 'Plan',
  days: [{ weekday: 1, routine: 'Day' }],
  routines: [
    {
      name: 'Day',
      blocks: [
        { kind: 'sets', exercise: 'push-up', sets: 3, reps: 10 },
        { kind: 'sets', exercise: 'plank', sets: 2, reps: 30 },
      ],
    },
  ],
}

describe('plan edits', () => {
  it('collapses consecutive edits of the same amount and undoes the last one', () => {
    let swaps = addPlanEdit({}, 'routine:Day', { blockIndex: 0, sets: 4 })
    swaps = addPlanEdit(swaps, 'routine:Day', { blockIndex: 0, sets: 5 })
    swaps = addPlanEdit(swaps, 'routine:Day', { blockIndex: 0, exerciseIndex: 0, value: 12 })
    swaps = addPlanEdit(swaps, 'routine:Day', { blockIndex: 0, exerciseIndex: 0, value: 13 })

    expect(swaps['routine:Day']).toEqual([
      { blockIndex: 0, sets: 5 },
      { blockIndex: 0, exerciseIndex: 0, value: 13 },
    ])
    expect(undoPlanEdit(undoPlanEdit(swaps, 'routine:Day'), 'routine:Day')).toEqual({})
  })

  it('applies swaps, amounts and removals in order', () => {
    const compiled = compilePlanSource(source, {
      catalog: exerciseCatalog,
      existingRoutines: [],
      today: '2030-01-01',
      language: 'en',
    })
    let swaps = addPlanEdit({}, 'routine:Day', { blockIndex: 0, sets: 5 })
    swaps = addPlanEdit(swaps, 'routine:Day', { blockIndex: 1, exerciseIndex: 0, remove: true })
    swaps = addPlanEdit(swaps, 'routine:Day', { blockIndex: 0, exerciseIndex: 0, value: 15 })

    const [routine] = applyPlanSwaps(compiled, source, swaps, []).routines
    expect(routine?.blocks).toHaveLength(1)
    expect(routine?.blocks[0]?.format).toMatchObject({ rounds: 5 })
    expect(routine?.blocks[0]?.exercises[0]?.targets[0]?.value).toBe(15)
  })

  it('changes a library day through a copy, new or already in the list', () => {
    const week: PlanSource = {
      ...source,
      days: [
        { weekday: 1, library: 'full-body-a' },
        { weekday: 4, library: 'full-body-a' },
      ],
      routines: [],
    }
    const compileWith = (existingRoutines: Routine[]) =>
      compilePlanSource(week, {
        catalog: exerciseCatalog,
        existingRoutines,
        today: '2030-01-01',
        language: 'en',
      })
    const swaps = addPlanEdit({}, 'library:full-body-a', { blockIndex: 0, sets: 9 })

    const fresh = compileWith([])
    const [added] = fresh.routines
    if (!added) {
      throw new Error('Expected the library routine')
    }
    const linked: Routine = {
      ...added,
      id: 'linked',
      libraryRoutineId: 'full-body-a',
      createdAt: '2030-01-01T00:00:00.000Z',
      updatedAt: '2030-01-01T00:00:00.000Z',
    }

    for (const existing of [[], [linked]]) {
      const result = applyPlanSwaps(compileWith(existing), week, swaps, existing)
      expect(result.routines).toHaveLength(1)
      expect(result.routines[0]).toMatchObject({ name: 'Full body A 2', libraryRoutineId: null })
      expect(result.routines[0]?.blocks[0]).toMatchObject({ format: { rounds: 9 } })
      expect(result.days).toEqual([
        { weekday: 1, routineName: 'Full body A 2' },
        { weekday: 4, routineName: 'Full body A 2' },
      ])
    }
  })

  it('numbers a copy of a copy from the original name', () => {
    const own = (name: string): Routine => ({
      id: name,
      name,
      description: '',
      blocks: [
        createBlock(createFormat('untilDone'), {
          exercises: [createExercise({ ref: catalogExerciseRef('push-up') })],
        }),
      ],
      libraryRoutineId: null,
      createdAt: '2030-01-01T00:00:00.000Z',
      updatedAt: '2030-01-01T00:00:00.000Z',
    })
    const copyOf = (name: string, routines: Routine[]) => {
      const week: PlanSource = { ...source, days: [{ weekday: 1, routine: name }], routines: [] }
      const compiled = compilePlanSource(week, {
        catalog: exerciseCatalog,
        existingRoutines: routines,
        today: '2030-01-01',
        language: 'en',
      })
      const swaps = addPlanEdit({}, `routine:${name}`, { blockIndex: 0, sets: 5 })
      return applyPlanSwaps(compiled, week, swaps, routines).routines[0]?.name
    }

    expect(copyOf('Day 2', [own('Day'), own('Day 2')])).toBe('Day 3')
    // Nothing says this one is a copy.
    expect(copyOf('Block 2', [own('Block 2')])).toBe('Block 2 2')
  })
})
