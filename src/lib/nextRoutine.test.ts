import { describe, expect, it } from 'vitest'
import { nextRoutine, sessionFinishedToday } from './nextRoutine'
import type { Routine, WorkoutSession } from './routines'

function routine(id: string, createdAt: string): Routine {
  return {
    id,
    name: id,
    description: '',
    blocks: [],
    libraryRoutineId: null,
    createdAt,
    updatedAt: createdAt,
  }
}

function session(routineId: string, finishedAt: string): WorkoutSession {
  return {
    id: `${routineId}-${finishedAt}`,
    routineId,
    routineName: routineId,
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 60,
    prescription: [],
    items: [],
    plan: null,
    notes: '',
  }
}

const a = routine('a', '2026-12-01T10:00:00.000Z')
const b = routine('b', '2026-12-02T10:00:00.000Z')

describe('nextRoutine', () => {
  it('has nothing to suggest without routines', () => {
    expect(nextRoutine([], [session('gone', '2026-12-05T10:00:00.000Z')])).toBeNull()
  })

  it('suggests the newest routine before the first workout', () => {
    expect(nextRoutine([a, b], [])).toEqual({ routine: b, lastFinishedAt: null })
  })

  it('takes turns by the latest workout of each routine', () => {
    const sessions = [
      session('a', '2026-12-10T10:00:00.000Z'),
      session('b', '2026-12-08T10:00:00.000Z'),
      session('a', '2026-12-04T10:00:00.000Z'),
    ]
    expect(nextRoutine([a, b], sessions)).toEqual({
      routine: b,
      lastFinishedAt: '2026-12-08T10:00:00.000Z',
    })
  })

  it('suggests an untried routine only when it was saved after the last workout', () => {
    const done = session('a', '2026-12-10T10:00:00.000Z')
    expect(nextRoutine([a, b], [done])?.routine).toBe(a)

    const fresh = routine('c', '2026-12-11T10:00:00.000Z')
    expect(nextRoutine([a, b, fresh], [done])?.routine).toBe(fresh)
  })
})

describe('sessionFinishedToday', () => {
  it('finds the latest workout of the day', () => {
    const early = session('a', new Date(2026, 11, 24, 9).toISOString())
    const late = session('b', new Date(2026, 11, 24, 18).toISOString())
    const old = session('a', new Date(2026, 11, 23, 9).toISOString())
    expect(sessionFinishedToday([old, early, late], '2026-12-24')).toBe(late)
    expect(sessionFinishedToday([old], '2026-12-24')).toBeUndefined()
  })
})
