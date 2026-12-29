// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { WorkoutSession } from './routines'
import { createActiveWorkout } from './workoutClock'
import { isActiveWorkout, isRoutine, isTrainingPlan, isWorkoutSession } from './validators'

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

describe('confirmed', () => {
  const item = {
    blockId: 'b',
    exerciseName: 'Squat',
    catalogId: null,
    roundIndex: 0,
    setIndex: 0,
    side: null,
    target: { metric: 'reps', value: 5, weightKg: null },
    actual: { value: 5, weightKg: null, rpe: null, durationSeconds: null },
    completedAt: '2026-01-01T10:30:00.000Z',
  }

  it('is optional on performed items and boolean when present', () => {
    expect(isWorkoutSession({ ...base, items: [item] })).toBe(true)
    expect(isWorkoutSession({ ...base, items: [{ ...item, confirmed: false }] })).toBe(true)
    expect(isWorkoutSession({ ...base, items: [{ ...item, confirmed: 'yes' }] })).toBe(false)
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

describe('isRoutine readySeconds', () => {
  const routine = {
    id: 'r',
    name: 'R',
    description: '',
    blocks: [],
    libraryRoutineId: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  }

  it('is missing, null or a number from 0 to 120', () => {
    for (const readySeconds of [undefined, null, 0, 5, 120]) {
      expect(isRoutine({ ...routine, readySeconds })).toBe(true)
    }
    for (const readySeconds of [-1, 121, NaN, Infinity, '10', true]) {
      expect(isRoutine({ ...routine, readySeconds })).toBe(false)
    }
  })
})

describe('isActiveWorkout ready', () => {
  const workout = createActiveWorkout({
    id: 'r',
    name: 'R',
    description: '',
    blocks: [],
    libraryRoutineId: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  })
  const ready = (then: unknown) => ({
    ...workout,
    activity: { kind: 'ready', seconds: 10, asked: true, startedAt: 1, then },
  })

  it('accepts a workout without the field, and a countdown that leads somewhere', () => {
    expect(isActiveWorkout(workout)).toBe(true)
    expect(isActiveWorkout({ ...workout, readySeconds: 0 })).toBe(true)
    expect(isActiveWorkout({ ...workout, readySeconds: -3 })).toBe(false)
    expect(isActiveWorkout(ready(undefined))).toBe(true)
    const spec = { kind: 'round', blockId: 'b', roundIndex: 0, seconds: 30 }
    expect(isActiveWorkout(ready({ spec, elapsed: 12 }))).toBe(true)
  })

  it('rejects a countdown that leads into a rest, another countdown or nothing sound', () => {
    const rest = { kind: 'rest', seconds: 5 }
    expect(isActiveWorkout(ready({ spec: rest, elapsed: 0 }))).toBe(false)
    expect(
      isActiveWorkout(ready({ spec: { kind: 'ready', seconds: 1, asked: true }, elapsed: 0 })),
    ).toBe(false)
    const spec = { kind: 'hold', key: 'k', index: 0, seconds: 30 }
    expect(isActiveWorkout(ready({ spec, elapsed: -1 }))).toBe(false)
    expect(isActiveWorkout(ready({ spec }))).toBe(false)
    expect(isActiveWorkout(ready({ spec: { kind: 'hold' }, elapsed: 0 }))).toBe(false)
  })
})
