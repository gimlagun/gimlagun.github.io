// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isStoredRoutine, isStoredSession, isStoredTarget } from './storedValidation'

const target = (value: unknown, extra: Record<string, unknown> = {}) => ({
  metric: 'reps',
  value,
  weightKg: null,
  rpe: null,
  ...extra,
})

describe('isStoredTarget', () => {
  it('takes a number, a range or null', () => {
    expect(isStoredTarget(target(8))).toBe(true)
    expect(isStoredTarget(target({ min: 6, max: 10 }))).toBe(true)
    expect(isStoredTarget(target({ min: 6, max: null }))).toBe(true)
    expect(isStoredTarget(target(null))).toBe(true)
    expect(isStoredTarget(target(8, { rpe: 8, weightKg: 40 }))).toBe(true)
  })

  it('refuses the rest, and the old target without an effort', () => {
    expect(isStoredTarget(target(-1))).toBe(false)
    expect(isStoredTarget(target({ min: 10, max: 6 }))).toBe(false)
    expect(isStoredTarget(target('8'))).toBe(false)
    expect(isStoredTarget(target(8, { rpe: 11 }))).toBe(false)
    expect(isStoredTarget({ metric: 'reps', value: 8, weightKg: null })).toBe(false)
    expect(isStoredTarget(target(8, { metric: 'jumps' }))).toBe(false)
  })
})

describe('isStoredRoutine and isStoredSession', () => {
  const routine = {
    id: 'r',
    name: 'R',
    description: '',
    blocks: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  }

  it('take a routine without the optional fields', () => {
    expect(isStoredRoutine(routine)).toBe(true)
    expect(isStoredRoutine({ ...routine, libraryRoutineId: null, readySeconds: null })).toBe(true)
    expect(isStoredRoutine({ ...routine, readySeconds: 500 })).toBe(false)
    expect(isStoredRoutine({ ...routine, planOnly: false })).toBe(false)
    expect(isStoredRoutine({ ...routine, blocks: [{ id: 'b' }] })).toBe(false)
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
    expect(isStoredSession(session)).toBe(true)
    expect(isStoredSession({ ...session, blockTimes: { b: [10, 12] } })).toBe(true)
    expect(isStoredSession({ ...session, blockTimes: { b: 10 } })).toBe(false)
    expect(isStoredSession({ ...session, notes: 3 })).toBe(false)
  })
})
