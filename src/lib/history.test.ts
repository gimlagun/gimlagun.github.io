// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lastPerformedSets, summarizeSessions } from './history'
import {
  catalogExerciseRef,
  customExerciseRef,
  type Metric,
  type PerformedItem,
  type WorkoutSession,
} from './routines'

function item(
  exerciseName: string,
  value: number,
  weightKg: number | null,
  metric: Metric = 'reps',
  catalogId: string | null = null,
): PerformedItem {
  return {
    blockId: 'block-1',
    exerciseName,
    catalogId,
    roundIndex: 0,
    setIndex: 0,
    side: null,
    target: { metric, value, weightKg, rpe: null },
    actual: { value, weightKg, rpe: null, durationSeconds: null },
    completedAt: '2026-01-01T00:00:00.000Z',
  }
}

function session(
  overrides: Partial<WorkoutSession> & Pick<WorkoutSession, 'id' | 'finishedAt'>,
): WorkoutSession {
  return {
    routineId: 'routine-1',
    routineName: 'Push day',
    startedAt: overrides.finishedAt,
    durationSeconds: 600,
    prescription: [],
    items: [],
    ...overrides,
    plan: overrides.plan ?? null,
    notes: overrides.notes ?? '',
  }
}

describe('lastPerformedSets', () => {
  it('picks the most recent session containing the exercise', () => {
    const older = session({
      id: 'older',
      finishedAt: '2026-01-01T00:00:00.000Z',
      items: [item('Bench press', 10, 35)],
    })
    const newer = session({
      id: 'newer',
      finishedAt: '2026-02-01T00:00:00.000Z',
      items: [item('Bench press', 8, 45), item('Squat', 12, 60)],
    })

    const result = lastPerformedSets(
      [older, newer],
      { ref: customExerciseRef('Bench press') },
      'en',
    )

    expect(result?.sets).toHaveLength(1)
    expect(result?.sets[0]?.actual.weightKg).toBe(45)
    expect(result?.finishedAt).toBe('2026-02-01T00:00:00.000Z')
  })

  it('returns null when the exercise has never been performed', () => {
    expect(lastPerformedSets([], { ref: customExerciseRef('Deadlift') }, 'en')).toBeNull()
  })

  it('matches a catalog exercise by id even when its name changed', () => {
    const older = session({
      id: 'older',
      finishedAt: '2026-01-01T00:00:00.000Z',
      items: [item('Dominada', 8, null, 'reps', 'pull-up')],
    })
    const newer = session({
      id: 'newer',
      finishedAt: '2026-02-01T00:00:00.000Z',
      items: [
        item('Pull-up', 10, null, 'reps', 'pull-up'),
        item('Squat', 12, 60, 'reps', 'back-squat'),
      ],
    })

    const result = lastPerformedSets([older, newer], { ref: catalogExerciseRef('pull-up') }, 'en')

    expect(result?.sets).toHaveLength(1)
    expect(result?.sets[0]?.actual.value).toBe(10)
  })

  it('does not match a different catalog exercise with the same name', () => {
    const only = session({
      id: 'only',
      finishedAt: '2026-01-01T00:00:00.000Z',
      items: [item('Dip', 8, null, 'reps', 'chest-dip')],
    })

    expect(lastPerformedSets([only], { ref: catalogExerciseRef('triceps-dip') }, 'en')).toBeNull()
  })
})

describe('summarizeSessions', () => {
  it('adds up workouts, time, volume and distance', () => {
    const stats = summarizeSessions([
      session({
        id: 'a',
        finishedAt: '2026-01-01T00:00:00.000Z',
        durationSeconds: 600,
        items: [item('Bench press', 10, 40)],
      }),
      session({
        id: 'b',
        finishedAt: '2026-01-02T00:00:00.000Z',
        durationSeconds: 300,
        items: [item('Run', 400, null, 'distance')],
      }),
    ])

    expect(stats).toEqual({
      workouts: 2,
      totalSeconds: 900,
      volumeKg: 400,
      distanceMeters: 400,
    })
  })
})

it('leaves the help of an assisted machine out of the volume', () => {
  const stats = summarizeSessions([
    session({
      id: 'assisted',
      finishedAt: '2026-01-01T00:00:00.000Z',
      items: [item('Assisted pull-up machine', 8, 35, 'reps', 'assisted-pull-up-machine')],
    }),
  ])

  expect(stats.volumeKg).toBe(0)
})
