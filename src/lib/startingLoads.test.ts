import { describe, expect, it } from 'vitest'
import type { Block } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { PerformanceSource } from './history'
import { catalogExerciseRef, type PerformedItem, type Routine } from './routines'
import { startingLoads } from './startingLoads'

const EDITED = '2026-01-10T10:00:00.000Z'
const BEFORE = '2026-01-05T10:00:00.000Z'
const AFTER = '2026-01-12T10:00:00.000Z'
const LATER = '2026-01-14T10:00:00.000Z'

const sets = (
  id: string,
  catalogId: string,
  ...targets: Block['exercises'][number]['targets']
): Block =>
  createBlock(
    { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
    {
      id: 'block',
      exercises: [createExercise({ id, ref: catalogExerciseRef(catalogId), targets })],
    },
  )

function squatRoutine(weightKg: number | null): Routine {
  const block = sets('squat', 'back-squat', createTarget({ value: 8, weightKg }))
  return {
    id: 'r',
    name: 'R',
    description: '',
    blocks: [block],
    libraryRoutineId: null,
    createdAt: EDITED,
    updatedAt: EDITED,
  }
}

function done(
  finishedAt: string,
  blockId: string,
  value: number,
  ...weights: (number | null)[]
): PerformanceSource {
  const items = weights.map((weightKg, setIndex): PerformedItem => ({
    blockId,
    exerciseName: 'Back squat',
    catalogId: 'back-squat',
    roundIndex: 0,
    setIndex,
    side: null,
    target: { metric: 'reps', value, weightKg: null, rpe: null },
    actual: { value, weightKg, rpe: null, durationSeconds: null },
    completedAt: finishedAt,
  }))
  return { finishedAt, items }
}

const loads = (weightKg: number | null, ...sources: PerformanceSource[]) =>
  startingLoads(squatRoutine(weightKg), sources, 'en')

describe('startingLoads', () => {
  it('has nothing to add without history', () => {
    expect(loads(60)).toEqual({})
    expect(loads(null)).toEqual({})
  })

  it('takes the heaviest weight of the last time the block was done', () => {
    expect(loads(60, done(AFTER, 'block', 8, 90), done(LATER, 'block', 8, 62.5, 65))).toEqual({
      squat: [65],
    })
  })

  it('looks past a time without any weight', () => {
    expect(loads(60, done(AFTER, 'block', 8, 65), done(LATER, 'block', 8, null))).toEqual({
      squat: [65],
    })
  })

  it('ignores a weight logged for an exercise that takes none', () => {
    const routine = squatRoutine(null)
    const block = sets('incline', 'incline-push-up', createTarget({ value: 8 }))
    const source = done(AFTER, 'block', 8, 10)
    const items = source.items.map((item) => ({
      ...item,
      exerciseName: 'Incline push-up',
      catalogId: 'incline-push-up',
    }))
    expect(startingLoads({ ...routine, blocks: [block] }, [{ ...source, items }], 'en')).toEqual({})
  })

  it('leaves the weight of a routine edited since', () => {
    expect(loads(60, done(BEFORE, 'block', 8, 50))).toEqual({})
    expect(loads(null, done(BEFORE, 'block', 8, 50))).toEqual({ squat: [50] })
  })

  it('borrows from another routine only without a weight, and never from fewer reps', () => {
    expect(loads(60, done(AFTER, 'other', 10, 55))).toEqual({})
    expect(loads(null, done(LATER, 'other', 3, 100), done(AFTER, 'other', 10, 55))).toEqual({
      squat: [55],
    })
    expect(loads(null, done(LATER, 'other', 3, 100))).toEqual({})
  })
})

it('opens an assisted exercise with the least help of the last time', () => {
  const routine = squatRoutine(null)
  const [block] = routine.blocks
  const [exercise] = block?.exercises ?? []
  if (!exercise) throw new Error('expected an exercise')
  exercise.ref = catalogExerciseRef('assisted-pull-up-machine')
  const past = done(AFTER, 'block', 8, 35, 30)
  for (const performed of past.items) performed.catalogId = 'assisted-pull-up-machine'

  expect(startingLoads(routine, [past], 'en')).toEqual({ squat: [30] })
})

describe('startingLoads by target', () => {
  const pyramid = (...weights: (number | null)[]): Routine => {
    const routine = squatRoutine(null)
    return {
      ...routine,
      blocks: [
        sets(
          'squat',
          'back-squat',
          ...weights.map((weightKg, round) => createTarget({ value: 8 - round, weightKg })),
        ),
      ],
    }
  }

  it('gives the weight of the last time to every target without one', () => {
    expect(startingLoads(pyramid(null, null, null), [done(AFTER, 'block', 8, 70)], 'en')).toEqual({
      squat: [70, 70, 70],
    })
  })

  it('keeps what a target asks for, unless the routine was edited before the last time', () => {
    const asks = pyramid(60, null, 80)
    expect(startingLoads(asks, [done(BEFORE, 'block', 8, 70)], 'en')).toEqual({
      squat: [60, 70, 80],
    })
    // Only the first round was done: the others have no weight of their own to follow.
    expect(startingLoads(asks, [done(AFTER, 'block', 8, 70)], 'en')).toEqual({
      squat: [70, 70, 80],
    })
  })

  it('borrows for a target from sets of at least as many reps, by its own amount', () => {
    const routine = pyramid(null, null)
    const source = done(AFTER, 'other', 7, 55)
    // The first target asks for 8 reps, the second for 7.
    expect(startingLoads(routine, [source], 'en')).toEqual({ squat: [null, 55] })
  })

  it('follows each round with its own weight, so a pyramid is not flattened', () => {
    const routine = squatRoutine(60)
    const targets = [60, 70, 80].map((weightKg) => createTarget({ value: 8, weightKg }))
    const pyramid = { ...routine, blocks: [sets('squat', 'back-squat', ...targets)] }
    const past = done(AFTER, 'block', 8, 62.5, 72.5, 82.5)
    const items = past.items.map((item, roundIndex) => ({ ...item, roundIndex }))

    expect(startingLoads(pyramid, [{ ...past, items }], 'en')).toEqual({
      squat: [62.5, 72.5, 82.5],
    })
  })

  it('leaves out a round added during the workout', () => {
    const routine = squatRoutine(null)
    const targets = [10, 8, 6].map((value) => createTarget({ value, weightKg: null }))
    routine.blocks = [sets('squat', 'back-squat', ...targets)]
    const source = done(AFTER, 'block', 10, 40, 50, 60, 60)
    source.items.forEach((item, round) => {
      item.roundIndex = round
    })
    expect(startingLoads(routine, [source], 'en')).toEqual({ squat: [40, 50, 60] })
  })
})
