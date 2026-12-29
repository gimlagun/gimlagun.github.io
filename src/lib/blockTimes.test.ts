// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { lastBlockTime, sessionBlockTimes } from './blockTimes'
import { catalogExerciseRef, type WorkoutSession } from './routines'

function session(
  id: string,
  finishedAt: string,
  prescription: Block[],
  blockTimes?: Record<string, number[]>,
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

const exercise = (weightKg: number | null = null, id = 'e1', catalogId = 'push-up'): Exercise =>
  createExercise({
    id,
    ref: catalogExerciseRef(catalogId),
    targets: [createTarget({ metric: 'reps', value: 10, weightKg })],
  })

const forTime = (
  id: string,
  rounds = 3,
  exercises = [exercise()],
  capSeconds: number | null = null,
) => createBlock({ kind: 'forTime', rounds, capSeconds }, { id, exercises })

describe('lastBlockTime', () => {
  const block = forTime('ft')

  it('takes the most recent session with a time', () => {
    const sessions = [
      session('new', '2026-03-01T10:00:00.000Z', [block], { ft: [500] }),
      session('old', '2026-01-01T10:00:00.000Z', [block], { ft: [700] }),
      session('none', '2026-04-01T10:00:00.000Z', [block]),
    ]
    expect(lastBlockTime(sessions, 'r', block)).toBe(500)
  })

  it('compares the best repeat', () => {
    const sessions = [session('a', '2026-03-01T10:00:00.000Z', [block], { ft: [520, 480, 500] })]
    expect(lastBlockTime(sessions, 'r', block)).toBe(480)
  })

  it('ignores changed work, a block that is not for time and other routines', () => {
    const moreRounds = forTime('ft', 4)
    const otherExercise = forTime('ft', 3, [exercise(null, 'e1', 'squat')])
    const otherTarget = forTime('ft', 3, [
      createExercise({
        id: 'e1',
        ref: catalogExerciseRef('push-up'),
        targets: [createTarget({ value: 12 })],
      }),
    ])
    const sets = createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 60 },
      { id: 'ft', exercises: [exercise()] },
    )
    const sessions = [
      session('a', '2026-03-01T10:00:00.000Z', [moreRounds], { ft: [1] }),
      session('b', '2026-03-02T10:00:00.000Z', [otherExercise], { ft: [2] }),
      session('c', '2026-03-03T10:00:00.000Z', [sets], { ft: [3] }),
      session('d', '2026-03-04T10:00:00.000Z', [block], { ft: [4] }, 'other'),
      session('e', '2026-03-05T10:00:00.000Z', [otherTarget], { ft: [5] }),
    ]
    expect(lastBlockTime(sessions, 'r', block)).toBeNull()
  })

  it('accepts changed weights, exercise ids and time cap', () => {
    const heavier = forTime('ft', 3, [exercise(40, 'other-id')], 900)
    expect(
      lastBlockTime(
        [session('a', '2026-03-01T10:00:00.000Z', [heavier], { ft: [321] })],
        'r',
        block,
      ),
    ).toBe(321)
  })
})

describe('sessionBlockTimes', () => {
  it('lists the for-time blocks in prescription order, with the best repeat', () => {
    const a = forTime('a')
    const b = forTime('b')
    const sets = createBlock(
      { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
      { id: 'c' },
    )
    const result = sessionBlockTimes(
      session('s', '2026-03-01T10:00:00.000Z', [a, b, sets], { b: [10, 8], a: [20], c: [5] }),
    )
    expect(result.map((item) => [item.block.id, item.seconds, item.times])).toEqual([
      ['a', 20, [20]],
      ['b', 8, [10, 8]],
    ])
    expect(sessionBlockTimes(session('s', '2026-03-01T10:00:00.000Z', [a]))).toEqual([])
  })
})
