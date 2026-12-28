import { describe, expect, it } from 'vitest'
import { createSetsBlock } from './blocks'
import type { PerformanceSource } from './history'
import { catalogExerciseRef, type PerformedItem, type Routine } from './routines'
import { startingLoads } from './startingLoads'

const EDITED = '2026-01-10T10:00:00.000Z'
const BEFORE = '2026-01-05T10:00:00.000Z'
const AFTER = '2026-01-12T10:00:00.000Z'
const LATER = '2026-01-14T10:00:00.000Z'

function squatRoutine(weightKg: number | null): Routine {
  const block = createSetsBlock({
    id: 'block',
    exercise: {
      id: 'squat',
      ref: catalogExerciseRef('back-squat'),
      perSide: false,
      target: { metric: 'reps', value: 8, weightKg },
    },
  })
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
    target: { metric: 'reps', value, weightKg: null },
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
      squat: 65,
    })
  })

  it('looks past a time without any weight', () => {
    expect(loads(60, done(AFTER, 'block', 8, 65), done(LATER, 'block', 8, null))).toEqual({
      squat: 65,
    })
  })

  it('ignores a weight logged for an exercise that takes none', () => {
    const routine = squatRoutine(null)
    const block = createSetsBlock({
      id: 'block',
      exercise: {
        id: 'incline',
        ref: catalogExerciseRef('incline-push-up'),
        perSide: false,
        target: { metric: 'reps', value: 8, weightKg: null },
      },
    })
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
    expect(loads(null, done(BEFORE, 'block', 8, 50))).toEqual({ squat: 50 })
  })

  it('borrows from another routine only without a weight, and never from fewer reps', () => {
    expect(loads(60, done(AFTER, 'other', 10, 55))).toEqual({})
    expect(loads(null, done(LATER, 'other', 3, 100), done(AFTER, 'other', 10, 55))).toEqual({
      squat: 55,
    })
    expect(loads(null, done(LATER, 'other', 3, 100))).toEqual({})
  })
})

it('opens an assisted exercise with the least help of the last time', () => {
  const routine = squatRoutine(null)
  const [block] = routine.blocks
  if (block?.kind !== 'sets') throw new Error('expected sets')
  block.exercise.ref = catalogExerciseRef('assisted-pull-up-machine')
  const past = done(AFTER, 'block', 8, 35, 30)
  for (const performed of past.items) performed.catalogId = 'assisted-pull-up-machine'

  expect(startingLoads(routine, [past], 'en')).toEqual({ squat: 30 })
})
