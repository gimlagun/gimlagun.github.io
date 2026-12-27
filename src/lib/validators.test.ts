// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { WorkoutSession } from './routines'
import { isRoutine, isTrainingPlan, isWorkoutSession } from './validators'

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

describe('isRoutine planOnly', () => {
  const routine = {
    id: 'r',
    name: 'R',
    description: '',
    blocks: [],
    libraryRoutineId: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  }

  it('is missing or true, nothing else', () => {
    expect(isRoutine(routine)).toBe(true)
    expect(isRoutine({ ...routine, planOnly: true })).toBe(true)
    for (const planOnly of [false, null, 1, 'true']) {
      expect(isRoutine({ ...routine, planOnly })).toBe(false)
    }
  })
})

describe('isTrainingPlan answers', () => {
  const plan = {
    id: 'p',
    name: 'P',
    description: '',
    startDate: '2026-01-05',
    days: [{ weekday: 1, routineId: 'r' }],
    status: 'active',
    generator: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  }
  const answers = {
    experience: 'beginner',
    sessionMinutes: 45,
    equipment: ['dumbbell'],
    easeOn: ['knees'],
  }

  it('are missing, null or complete', () => {
    expect(isTrainingPlan(plan)).toBe(true)
    expect(isTrainingPlan({ ...plan, answers: null })).toBe(true)
    expect(isTrainingPlan({ ...plan, answers })).toBe(true)
    for (const damaged of [{}, 'x', { ...answers, equipment: ['spaceship'] }]) {
      expect(isTrainingPlan({ ...plan, answers: damaged })).toBe(false)
    }
  })
})
