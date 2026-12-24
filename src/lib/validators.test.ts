// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { WorkoutSession } from './routines'
import { isWorkoutSession } from './validators'

const base: WorkoutSession = {
  id: 's',
  routineId: 'r',
  routineName: 'R',
  startedAt: '2026-01-01T10:00:00.000Z',
  finishedAt: '2026-01-01T11:00:00.000Z',
  durationSeconds: 10,
  prescription: [],
  items: [],
  plan: null,
  notes: '',
}

describe('isWorkoutSession block times', () => {
  it('accepts a session without them, or with valid ones', () => {
    expect(isWorkoutSession(base)).toBe(true)
    expect(isWorkoutSession({ ...base, blockTimes: {} })).toBe(true)
    expect(isWorkoutSession({ ...base, blockTimes: { a: 0, b: 754 } })).toBe(true)
  })

  it('rejects anything else', () => {
    for (const blockTimes of [null, [], 5, { a: -1 }, { a: '1' }, { a: Infinity }, { a: NaN }]) {
      expect(isWorkoutSession({ ...base, blockTimes })).toBe(false)
    }
  })
})
