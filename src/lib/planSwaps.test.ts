import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { blockExercises } from './blocks'
import { addPlanEdit, applyPlanSwaps, undoPlanEdit } from './planSwaps'
import { compilePlanSource, type PlanSource } from './planSource'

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
    expect(routine?.blocks[0]).toMatchObject({ kind: 'sets', sets: 5 })
    expect(
      blockExercises(routine?.blocks[0] ?? compiled.routines[0]!.blocks[0]!)[0]?.target.value,
    ).toBe(15)
  })
})
