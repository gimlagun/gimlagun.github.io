import { describe, expect, it } from 'vitest'
import { blockOnTheClock } from './blockClock'
import { createCircuitBlock, createSetsBlock } from './blocks'
import { catalogExerciseRef, createExercise } from './routines'
import { swapExercise } from './swapExercise'

const reps = (id: string, weightKg: number | null = null) =>
  createExercise({
    ref: catalogExerciseRef(id),
    target: { metric: 'reps', value: 8, weightKg },
  })

describe('swapExercise', () => {
  it('keeps the sets and reps but not the weights of the old lift', () => {
    const block = createSetsBlock({
      exercise: reps('back-squat', 60),
      sets: 4,
      warmup: [{ value: 5, weightKg: 40 }],
    })
    const [next] = swapExercise([block], {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'front-squat',
    })

    expect(next).toMatchObject({
      id: block.id,
      sets: 4,
      warmup: [{ value: 5, weightKg: null }],
      exercise: {
        ref: { source: 'catalog', catalogId: 'front-squat' },
        target: { metric: 'reps', value: 8, weightKg: null },
      },
    })
  })

  it('drops the warm-up sets when the new exercise does not take them', () => {
    const block = createSetsBlock({
      exercise: reps('bench-press', 60),
      warmup: [{ value: 5, weightKg: 40 }],
    })
    const swap = { blockIndex: 0, exerciseIndex: 0, exerciseId: 'push-up' }

    expect(swapExercise([block], swap)[0]).toMatchObject({ warmup: [] })
  })

  it('uses the new exercise’s own target when it is measured differently, and back', () => {
    const block = blockOnTheClock(
      createSetsBlock({ exercise: reps('back-squat'), sets: 3, restSeconds: 90 }),
    )
    const toHold = swapExercise([block], { blockIndex: 0, exerciseIndex: 0, exerciseId: 'plank' })
    const hold = toHold[0]
    if (hold?.kind !== 'sets') throw new Error('sets expected')
    expect(hold.exercise.target.metric).toBe('time')
    // A hold runs its own countdown, with the rest after it.
    expect(hold.setDurationSeconds).toBe(hold.exercise.target.value)
    expect(hold.restSeconds).toBeGreaterThanOrEqual(90)

    const back = swapExercise(toHold, {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'back-squat',
    })[0]
    if (back?.kind !== 'sets') throw new Error('sets expected')
    expect(back.restSeconds).toBe(0)
    expect(back.setDurationSeconds).toBeGreaterThan(90)
  })

  it('re-times the round of a circuit and changes only that exercise', () => {
    const block = blockOnTheClock(
      createCircuitBlock({
        exercises: [reps('push-up'), reps('back-squat')],
        rounds: 3,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: 60,
      }),
    )
    const next = swapExercise([block], { blockIndex: 0, exerciseIndex: 1, exerciseId: 'plank' })[0]
    if (block.kind !== 'circuit' || next?.kind !== 'circuit') throw new Error('circuit expected')
    expect(next.exercises[0]).toEqual(block.exercises[0])
    expect(next.restBetweenExercisesSeconds).toBe(10)
    expect(next.restBetweenRoundsSeconds).toBe(0)
    expect(next.roundDurationSeconds).toBeGreaterThan(60)
  })

  it('ignores a swap that points nowhere', () => {
    const blocks = [createSetsBlock({ exercise: reps('back-squat') })]
    expect(swapExercise(blocks, { blockIndex: 3, exerciseIndex: 0, exerciseId: 'plank' })).toBe(
      blocks,
    )
    expect(swapExercise(blocks, { blockIndex: 0, exerciseIndex: 0, exerciseId: 'nope' })).toBe(
      blocks,
    )
  })
})
