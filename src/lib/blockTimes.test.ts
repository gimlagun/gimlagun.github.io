// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lastBlockTime, sessionBlockTimes } from './blockTimes'
import { createForTimeBlock, createLadderBlock } from './blocks'
import {
  catalogExerciseRef,
  createExercise,
  type RoutineBlock,
  type WorkoutSession,
} from './routines'

function session(
  id: string,
  finishedAt: string,
  prescription: RoutineBlock[],
  blockTimes?: Record<string, number>,
  routineId = 'r',
): WorkoutSession {
  return {
    id,
    routineId,
    routineName: 'Routine',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 100,
    prescription,
    items: [],
    plan: null,
    notes: '',
    ...(blockTimes ? { blockTimes } : {}),
  }
}

const exercise = (weightKg: number | null = null, id = 'e1') =>
  createExercise({
    id,
    ref: catalogExerciseRef('push-up'),
    target: { metric: 'reps', value: 10, weightKg },
  })

describe('lastBlockTime', () => {
  const block = createForTimeBlock({ id: 'ft', rounds: 3, exercises: [exercise()] })

  it('takes the most recent session with a time', () => {
    const sessions = [
      session('new', '2026-03-01T10:00:00.000Z', [block], { ft: 500 }),
      session('old', '2026-01-01T10:00:00.000Z', [block], { ft: 700 }),
      session('none', '2026-04-01T10:00:00.000Z', [block]),
    ]
    expect(lastBlockTime(sessions, 'r', block)).toBe(500)
  })

  it('ignores changed work and other routines', () => {
    const moreRounds = { ...block, rounds: 4 }
    const otherExercise = createForTimeBlock({
      id: 'ft',
      rounds: 3,
      exercises: [createExercise({ id: 'e1', ref: catalogExerciseRef('squat') })],
    })
    const ladder = createLadderBlock({ id: 'ft', exercises: [exercise()], scheme: [3, 2, 1] })
    const sessions = [
      session('a', '2026-03-01T10:00:00.000Z', [moreRounds], { ft: 1 }),
      session('b', '2026-03-02T10:00:00.000Z', [otherExercise], { ft: 2 }),
      session('c', '2026-03-03T10:00:00.000Z', [ladder], { ft: 3 }),
      session('d', '2026-03-04T10:00:00.000Z', [block], { ft: 4 }, 'other'),
    ]
    expect(lastBlockTime(sessions, 'r', block)).toBeNull()
  })

  it('accepts changed weights, exercise ids and time cap', () => {
    const heavier = createForTimeBlock({
      id: 'ft',
      rounds: 3,
      timeCapSeconds: 900,
      exercises: [exercise(40, 'other-id')],
    })
    expect(
      lastBlockTime([session('a', '2026-03-01T10:00:00.000Z', [heavier], { ft: 321 })], 'r', block),
    ).toBe(321)
  })
})

describe('sessionBlockTimes', () => {
  it('lists the timed blocks in prescription order', () => {
    const a = createForTimeBlock({ id: 'a' })
    const b = createLadderBlock({ id: 'b' })
    const result = sessionBlockTimes(
      session('s', '2026-03-01T10:00:00.000Z', [a, b], { b: 10, a: 20 }),
    )
    expect(result.map((item) => [item.block.id, item.seconds])).toEqual([
      ['a', 20],
      ['b', 10],
    ])
    expect(sessionBlockTimes(session('s', '2026-03-01T10:00:00.000Z', [a]))).toEqual([])
  })
})
