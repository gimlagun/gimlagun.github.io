// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isRoutine, isTarget, isWorkoutSession } from './validators'

const target = (value: unknown, extra: Record<string, unknown> = {}) => ({
  metric: 'reps',
  value,
  weightKg: null,
  rpe: null,
  ...extra,
})

describe('isTarget', () => {
  it('takes a number, a range or null', () => {
    expect(isTarget(target(8))).toBe(true)
    expect(isTarget(target({ min: 6, max: 10 }))).toBe(true)
    expect(isTarget(target({ min: 6, max: null }))).toBe(true)
    expect(isTarget(target(null))).toBe(true)
    expect(isTarget(target(8, { rpe: 8, weightKg: 40 }))).toBe(true)
  })

  it('refuses the rest, and the old target without an effort', () => {
    expect(isTarget(target(-1))).toBe(false)
    expect(isTarget(target({ min: 10, max: 6 }))).toBe(false)
    expect(isTarget(target('8'))).toBe(false)
    expect(isTarget(target(8, { rpe: 11 }))).toBe(false)
    expect(isTarget({ metric: 'reps', value: 8, weightKg: null })).toBe(false)
    expect(isTarget(target(8, { metric: 'jumps' }))).toBe(false)
  })
})

describe('isRoutine and isWorkoutSession', () => {
  const routine = {
    id: 'r',
    name: 'R',
    description: '',
    blocks: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  }

  it('take a routine without the optional fields', () => {
    expect(isRoutine(routine)).toBe(true)
    expect(isRoutine({ ...routine, libraryRoutineId: null, readySeconds: null })).toBe(true)
    expect(isRoutine({ ...routine, readySeconds: 500 })).toBe(false)
    expect(isRoutine({ ...routine, planOnly: false })).toBe(false)
    expect(isRoutine({ ...routine, blocks: [{ id: 'b' }] })).toBe(false)
  })

  it('take a session with no confirmed, date or block times', () => {
    const session = {
      id: 's',
      routineId: 'r',
      routineName: 'R',
      startedAt: '2025-01-01T00:00:00.000Z',
      finishedAt: '2025-01-01T00:30:00.000Z',
      durationSeconds: 1800,
      prescription: [],
      items: [],
      plan: { planId: 'p', planName: 'P', weekIndex: 1, weekday: 1 },
      notes: '',
    }
    expect(isWorkoutSession(session)).toBe(true)
    expect(isWorkoutSession({ ...session, blockTimes: { b: [10, 12] } })).toBe(true)
    expect(isWorkoutSession({ ...session, blockTimes: { b: 10 } })).toBe(false)
    expect(isWorkoutSession({ ...session, notes: 3 })).toBe(false)
  })
})
