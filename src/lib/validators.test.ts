// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { WorkoutSession } from './routines'
import { createBlock, createExercise } from './blockHelpers'
import { customExerciseRef } from './routines'
import { createRun, start } from './runClock'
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
  notes: '',
}

describe('isWorkoutSession block times', () => {
  it('accepts a session without them, or with valid ones', () => {
    expect(isWorkoutSession(base)).toBe(true)
    expect(isWorkoutSession({ ...base, blockTimes: {} })).toBe(true)
    expect(isWorkoutSession({ ...base, blockTimes: { a: [0], b: [754, 800] } })).toBe(true)
  })

  it('rejects anything else', () => {
    for (const blockTimes of [
      null,
      [],
      5,
      { a: 754 },
      { a: [-1] },
      { a: ['1'] },
      { a: [Infinity] },
      { a: [NaN] },
    ]) {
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
    target: { metric: 'reps', value: 5, weightKg: null, rpe: null },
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
    routineIds: ['r'],
    timesPerWeek: 3,
    currentSince: null,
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

  it('has each routine once, a number of times a week and a real date', () => {
    expect(isTrainingPlan({ ...plan, currentSince: plan.createdAt })).toBe(true)
    expect(isTrainingPlan({ ...plan, replaced: { r: ['old'] } })).toBe(true)
    for (const damaged of [
      { routineIds: ['r', 'r'] },
      { routineIds: 'r' },
      { timesPerWeek: 0 },
      { timesPerWeek: 2.5 },
      { currentSince: 'soon' },
      { currentSince: undefined },
      { replaced: { r: 'old' } },
    ]) {
      expect(isTrainingPlan({ ...plan, ...damaged }), JSON.stringify(damaged)).toBe(false)
    }
  })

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

describe('isActiveWorkout', () => {
  const routine = {
    id: 'r',
    name: 'R',
    description: '',
    libraryRoutineId: null,
    updatedAt: '2026-01-01T10:00:00.000Z',
    blocks: [
      createBlock(
        { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
        {
          id: 'b',
          exercises: [
            createExercise({ id: 'row', sides: 'inTurn', ref: customExerciseRef('Row') }),
            createExercise({ id: 'squat', ref: customExerciseRef('Squat') }),
          ],
        },
      ),
    ],
  }
  const workout = createRun(routine, { readySeconds: 10 })
  const stored = (change: Record<string, unknown>) => ({ ...workout, ...change })

  it('takes a run as the clock makes it, after a trip through JSON', () => {
    expect(isActiveWorkout(workout)).toBe(true)
    expect(isActiveWorkout(JSON.parse(JSON.stringify(workout)))).toBe(true)
    expect(isActiveWorkout(start(workout, 1000))).toBe(true)
  })

  it('checks the time to get into position', () => {
    expect(isActiveWorkout(stored({ readySeconds: 0 }))).toBe(true)
    for (const readySeconds of [-3, 121, NaN, '10', undefined]) {
      expect(isActiveWorkout(stored({ readySeconds }))).toBe(false)
    }
  })

  it('checks every field', () => {
    const bad: Record<string, unknown>[] = [
      { startedAt: '1' },
      { pausedAt: undefined },
      { pausedMs: null },
      { position: { ...workout.position, lead: { startedAt: 1, seconds: 2, elapsed: -1 } } },
      { position: { ...workout.position, workDone: 1 } },
      { amrapRounds: { a: '1' } },
      { amrapsOver: [1] },
      { banked: { a: null } },
      { loggedAway: { blockId: 'b', sets: [{ key: 'row', index: 0 }] } },
      { loads: { row: 40 } },
      { loads: { row: ['40'] } },
      { routine: { ...routine, updatedAt: 'later' } },
      { routine: { ...routine, blocks: [{ id: 'b' }] } },
    ]
    for (const change of bad) {
      expect(isActiveWorkout(stored(change)), JSON.stringify(change)).toBe(false)
    }
    expect(isActiveWorkout(stored({ loggedAway: { blockId: 'b', sets: [] } }))).toBe(true)
    expect(isActiveWorkout(stored({ loads: { row: [40, null] }, position: null }))).toBe(true)
  })

  it('wants the block order to be the routine blocks, each once', () => {
    expect(isActiveWorkout(stored({ blockOrder: [] }))).toBe(false)
    expect(isActiveWorkout(stored({ blockOrder: ['other'] }))).toBe(false)
    expect(isActiveWorkout(stored({ blockOrder: ['b', 'b'] }))).toBe(false)
  })

  it('wants entries that fit the routine: the sets, in order, each on its side', () => {
    const rows = workout.entries.row ?? []
    expect(rows.map((entry) => entry.side)).toEqual(['left', 'right', 'left', 'right'])

    expect(isActiveWorkout(stored({ entries: { row: rows } }))).toBe(false)
    expect(isActiveWorkout(stored({ entries: { ...workout.entries, row: rows.slice(1) } }))).toBe(
      false,
    )
    expect(
      isActiveWorkout(
        stored({
          entries: { ...workout.entries, row: rows.map((entry) => ({ ...entry, side: null })) },
        }),
      ),
    ).toBe(false)
    expect(isActiveWorkout(stored({ entries: { ...workout.entries, other: [] } }))).toBe(false)
    expect(
      isActiveWorkout(
        stored({
          entries: { ...workout.entries, row: [...rows.slice(1), { ...rows[0], done: 'yes' }] },
        }),
      ),
    ).toBe(false)
  })

  it('refuses the old workout', () => {
    expect(
      isActiveWorkout({ routine: { ...routine, createdAt: routine.updatedAt }, activity: null }),
    ).toBe(false)
    expect(isActiveWorkout(null)).toBe(false)
  })
})
