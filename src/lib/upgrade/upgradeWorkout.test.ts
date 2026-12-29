// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildSession } from '../workout'
import { createActiveWorkout } from '../workoutClock'
import type { ActiveWorkout, Routine } from '../routines'
import { isStoredSession } from './storedValidation'
import {
  createAmrapBlock,
  createExercise,
  createForTimeBlock,
  createIntervalBlock,
  createSetsBlock,
} from './oldFactories'
import { customExerciseRef } from '../routines'
import { START } from './fixtures'
import { isOldActiveWorkout } from './oldModel'
import { sessionFromOldWorkout } from './upgradeWorkout'

const routine: Routine = {
  id: 'routine',
  name: 'Strength',
  description: '',
  libraryRoutineId: null,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-01-01T00:00:00.000Z',
  blocks: [
    createSetsBlock({
      id: 'sets',
      sets: 3,
      exercise: createExercise({
        id: 'squat',
        ref: customExerciseRef('Squat'),
        target: { metric: 'reps', value: 5, weightKg: 60 },
      }),
    }),
    createForTimeBlock({
      id: 'race',
      rounds: 1,
      exercises: [createExercise({ id: 'burpee', ref: customExerciseRef('Burpee') })],
    }),
    createIntervalBlock({ id: 'run', name: 'Run', rounds: 2 }),
    createAmrapBlock({
      id: 'amrap',
      exercises: [createExercise({ id: 'pushup', ref: customExerciseRef('Push-up') })],
    }),
  ],
}

function started(change: (workout: ActiveWorkout) => ActiveWorkout = (w) => w): ActiveWorkout {
  const base = createActiveWorkout(routine)
  return change({ ...base, startedAt: START })
}

const done = (at: number) => ({
  value: 5,
  weightKg: 60,
  done: true,
  completedAt: at,
  side: null,
  rpe: null,
  durationSeconds: null,
})

const withSets = (workout: ActiveWorkout, sets: number): ActiveWorkout => ({
  ...workout,
  entries: {
    ...workout.entries,
    squat: (workout.entries.squat ?? []).map((entry, index) =>
      index < sets ? { ...entry, ...done(START + (index + 1) * 60_000) } : entry,
    ),
  },
})

const parsed = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

describe('sessionFromOldWorkout', () => {
  it('is null for a workout that never started, or has nothing done', () => {
    const draft = createActiveWorkout(routine)
    expect(sessionFromOldWorkout(parsed(draft))).toBeNull()
    expect(sessionFromOldWorkout(parsed(started()))).toBeNull()
    expect(sessionFromOldWorkout(parsed(withSets(draft, 2)))).toBeNull()
    expect(sessionFromOldWorkout({ routine })).toBeNull()
    expect(sessionFromOldWorkout(null)).toBeNull()
  })

  it('saves the sets done, ending at the last one and leaving out the pauses', () => {
    const workout = withSets(
      started((w) => ({ ...w, pausedMs: 90_000 })),
      2,
    )
    const stored = parsed(workout)
    expect(isOldActiveWorkout(stored)).toBe(true)
    const session = sessionFromOldWorkout(stored)

    expect(session).not.toBeNull()
    expect(isStoredSession(session)).toBe(true)
    expect(session?.finishedAt).toBe(new Date(START + 120_000).toISOString())
    expect(session?.startedAt).toBe(new Date(START).toISOString())
    expect(session?.durationSeconds).toBe(30)
    expect(session?.items).toHaveLength(2)
    expect(session?.prescription.map((block) => block.id)).toEqual(
      routine.blocks.map((block) => block.id),
    )
    expect(session?.notes).toBe('')
    expect(session?.items[1]?.actual).toEqual({
      value: 5,
      weightKg: 60,
      rpe: null,
      durationSeconds: null,
    })
  })

  it('makes what buildSession would have saved at that moment', () => {
    const workout = withSets(started(), 3)
    const expected = buildSession({
      routine,
      entries: workout.entries,
      startedAt: START,
      finishedAt: START + 180_000,
      durationSeconds: 180,
      plan: null,
      language: 'en',
      blockSeconds: () => 0,
    })
    const session = sessionFromOldWorkout(parsed(workout))

    expect(session?.items.map((item) => item.actual)).toEqual(
      expected.items.map((item) => item.actual),
    )
    expect(session?.items.map((item) => item.exerciseName)).toEqual(
      expected.items.map((item) => item.exerciseName),
    )
    expect(session?.durationSeconds).toBe(180)
  })

  it('counts an AMRAP round as work done', () => {
    const workout = started((w) => ({
      ...w,
      entries: { ...w.entries, amrap: [done(START + 5000), done(START + 9000)] },
    }))
    const session = sessionFromOldWorkout(parsed(workout))

    expect(session?.items).toHaveLength(2)
    expect(session?.items.every((item) => item.blockId === 'amrap')).toBe(true)
    expect(session?.finishedAt).toBe(new Date(START + 9000).toISOString())
  })

  it('has the same id every time, and another one for another start', () => {
    const workout = withSets(started(), 1)
    const first = sessionFromOldWorkout(parsed(workout))
    const second = sessionFromOldWorkout(parsed(workout))
    expect(first?.id).toBe(second?.id)
    expect(JSON.stringify(first)).toBe(JSON.stringify(second))

    const later = sessionFromOldWorkout(parsed({ ...workout, startedAt: START + 1 }))
    expect(later?.id).not.toBe(first?.id)
  })

  it('applies the loads of the session and its block order', () => {
    const workout = withSets(
      started((w) => ({
        ...w,
        loads: { squat: 80 },
        blockOrder: ['race', 'sets', 'run', 'amrap'],
      })),
      1,
    )
    const session = sessionFromOldWorkout(parsed(workout))

    expect(session?.prescription.map((block) => block.id)).toEqual(['race', 'sets', 'run', 'amrap'])
    expect(session?.items[0]?.target.weightKg).toBe(80)
  })

  it('keeps the time of a finished for-time block', () => {
    const workout = withSets(
      started((w) => ({
        ...w,
        blockElapsed: { race: 95.4 },
        entries: { ...w.entries, burpee: [done(START + 100_000)] },
      })),
      0,
    )
    const session = sessionFromOldWorkout(parsed(workout))
    expect(session?.blockTimes).toEqual({ race: [95] })
  })
})
