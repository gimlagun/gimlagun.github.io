// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  buildExerciseProgress,
  estimateOneRepMax,
  exerciseKey,
  isTrackableProgress,
  orderProgressByFavorites,
  progressSeries,
  progressSince,
  type ExerciseProgress,
} from './progression'
import type { PerformedItem, WorkoutSession } from './routines'

function item(overrides: Partial<PerformedItem> = {}): PerformedItem {
  return {
    blockId: 'block-1',
    exerciseName: 'Pull-up',
    catalogId: 'pull-up',
    roundIndex: 0,
    setIndex: 0,
    target: { metric: 'reps', value: 8, weightKg: null, rpe: null },
    actual: { value: 8, weightKg: null, rpe: null, durationSeconds: null },
    completedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
    side: overrides.side ?? null,
  }
}

function session(id: string, finishedAt: string, items: PerformedItem[]): WorkoutSession {
  return {
    id,
    routineId: 'routine-1',
    routineName: 'Pull day',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 1800,
    prescription: [],
    items,
    plan: null,
    notes: '',
  }
}

function only(progress: ExerciseProgress[]): ExerciseProgress {
  const [exercise] = progress
  if (!exercise) {
    throw new Error('expected one exercise')
  }
  return exercise
}

describe('exerciseKey', () => {
  it('prefers the catalog id', () => {
    expect(exerciseKey(item({ catalogId: 'pull-up', exerciseName: 'Dominada' }))).toBe('pull-up')
  })

  it('falls back to the normalized name', () => {
    expect(exerciseKey(item({ catalogId: null, exerciseName: '  Ring Row ' }))).toBe(
      'name:ring row',
    )
  })
})

describe('estimateOneRepMax', () => {
  it('uses the Epley formula', () => {
    expect(estimateOneRepMax(10, 40)).toBeCloseTo(53.33, 1)
  })

  it('takes a single as it is, and nothing from long sets or no weight', () => {
    expect(estimateOneRepMax(1, 100)).toBe(100)
    expect(estimateOneRepMax(11, 40)).toBeNull()
    expect(estimateOneRepMax(0, 40)).toBeNull()
    expect(estimateOneRepMax(5, 0)).toBeNull()
  })
})

describe('buildExerciseProgress', () => {
  it('merges one catalog exercise across sessions and display names', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [item({ exerciseName: 'Pull-up' })]),
      session('s2', '2026-01-02T00:00:00.000Z', [
        item({
          exerciseName: 'Dominada',
          actual: { value: 10, weightKg: null, rpe: null, durationSeconds: null },
        }),
      ]),
    ])

    expect(progress).toHaveLength(1)
    expect(progress[0]).toMatchObject({
      key: 'pull-up',
      name: 'Dominada',
      metric: 'reps',
      bestValue: 10,
      totalSets: 2,
    })
    expect(progress[0]?.sessions.map((summary) => summary.sessionId)).toEqual(['s2', 's1'])
  })

  it('separates exercises without a catalog id by name', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ catalogId: null, exerciseName: 'Ring row' }),
        item({ catalogId: null, exerciseName: 'Ring dip' }),
      ]),
    ])

    expect(progress.map((exercise) => exercise.key).sort()).toEqual([
      'name:ring dip',
      'name:ring row',
    ])
  })

  it('tracks the heaviest weight with its reps, and the estimated 1RM', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: 10, weightKg: 20, rpe: null, durationSeconds: null } }),
        item({ setIndex: 1, actual: { value: 8, weightKg: 25, rpe: null, durationSeconds: null } }),
      ]),
    ])

    expect(progress[0]).toMatchObject({ bestWeightKg: 25, bestWeightValue: 8 })
    expect(progress[0]?.bestOneRepMaxKg).toBeCloseTo(25 * (1 + 8 / 30))
  })

  it('keeps every set behind a session summary', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: 10, weightKg: 20, rpe: null, durationSeconds: null } }),
        item({
          setIndex: 1,
          actual: { value: 8, weightKg: 22.5, rpe: null, durationSeconds: null },
        }),
      ]),
    ])

    expect(progress[0]?.sessions[0]).toMatchObject({
      setCount: 2,
      sets: [
        { value: 10, weightKg: 20 },
        { value: 8, weightKg: 22.5 },
      ],
    })
  })

  it('keeps holds on their best duration', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({
          catalogId: 'hollow-hold',
          exerciseName: 'Hollow hold',
          target: { metric: 'time', value: 45, weightKg: null, rpe: null },
          actual: { value: 50, weightKg: null, rpe: null, durationSeconds: null },
        }),
      ]),
    ])

    expect(progress[0]).toMatchObject({ metric: 'time', bestValue: 50 })
  })

  it('ignores sets logged under an older metric', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({
          target: { metric: 'time', value: 60, weightKg: null, rpe: null },
          actual: { value: 60, weightKg: null, rpe: null, durationSeconds: null },
        }),
      ]),
      session('s2', '2026-01-02T00:00:00.000Z', [
        item({ actual: { value: 10, weightKg: null, rpe: null, durationSeconds: null } }),
      ]),
    ])

    expect(progress[0]?.metric).toBe('reps')
    expect(progress[0]?.sessions).toHaveLength(1)
    expect(progress[0]?.sessions[0]?.sessionId).toBe('s2')
  })

  it('counts sets with no logged value but leaves their best empty', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: null, weightKg: null, rpe: null, durationSeconds: null } }),
      ]),
    ])

    expect(progress[0]?.totalSets).toBe(1)
    expect(progress[0]?.bestValue).toBeNull()
  })

  it('orders exercises by most recently performed', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [item({ catalogId: 'pull-up' })]),
      session('s2', '2026-01-02T00:00:00.000Z', [
        item({ catalogId: 'push-up', exerciseName: 'Push-up' }),
      ]),
    ])

    expect(progress.map((exercise) => exercise.key)).toEqual(['push-up', 'pull-up'])
  })
})

describe('isTrackableProgress', () => {
  it('needs two sessions with a value to show a trend', () => {
    const single = buildExerciseProgress([session('s1', '2026-01-01T00:00:00.000Z', [item()])])

    expect(isTrackableProgress(only(single))).toBe(false)
  })

  it('tracks an exercise once two sessions logged a value', () => {
    const repeated = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [item()]),
      session('s2', '2026-01-02T00:00:00.000Z', [item()]),
    ])

    expect(isTrackableProgress(only(repeated))).toBe(true)
  })

  it('tracks loaded work from a single session', () => {
    const weighted = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: 5, weightKg: 40, rpe: null, durationSeconds: null } }),
      ]),
    ])

    expect(isTrackableProgress(only(weighted))).toBe(true)
  })

  it('does not count sessions without a logged value', () => {
    const empty = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: null, weightKg: null, rpe: null, durationSeconds: null } }),
      ]),
      session('s2', '2026-01-02T00:00:00.000Z', [
        item({ actual: { value: null, weightKg: null, rpe: null, durationSeconds: null } }),
      ]),
    ])

    expect(isTrackableProgress(only(empty))).toBe(false)
  })
})

function series(exercise: ExerciseProgress) {
  const { kind, points } = progressSeries(exercise)
  return [kind, ...points.map(({ value }) => value)]
}

/** One session a day from January 1st, each with its sets of [reps, weight]. */
function lifts(...days: [number, number | null][][]): ExerciseProgress {
  return only(
    buildExerciseProgress(
      days.map((sets, day) =>
        session(
          `s${day}`,
          `2026-01-0${day + 1}T00:00:00.000Z`,
          sets.map(([value, weightKg]) =>
            item({ actual: { value, weightKg, rpe: null, durationSeconds: null } }),
          ),
        ),
      ),
    ),
  )
}

describe('progressSeries', () => {
  it('follows the estimated max while every session with a weight has one', () => {
    expect(series(lifts([[1, 60]], [[12, null]], [[1, 65]]))).toEqual(['oneRepMax', 60, 65])
  })

  it('follows the weight when some sets are too long for an estimate', () => {
    expect(series(lifts([[15, 20]], [[8, 25]]))).toEqual(['weight', 20, 25])
  })

  it('follows the reps while the weight stays the same', () => {
    expect(series(lifts([[12, 20]], [[15, 20]]))).toEqual(['value', 12, 15])
    expect(series(lifts([[8, null]], [[9, 0]]))).toEqual(['value', 8, 9])
  })
})

describe('progressSince', () => {
  it('counts only what was done in the period', () => {
    const all = lifts([[5, 80]], [[5, 60]], [[8, 60]])
    expect(all).toMatchObject({ bestWeightKg: 80, bestWeightValue: 5, totalSets: 3 })
    expect(progressSince(all, '2026-01-02')).toMatchObject({
      bestWeightKg: 60,
      bestWeightValue: 8,
      totalSets: 2,
      bestOneRepMaxKg: 76,
    })
    expect(progressSince(all, '2026-02-01')).toMatchObject({ sessions: [], bestWeightKg: null })
  })
})

describe('orderProgressByFavorites', () => {
  it('puts favorites first and keeps the rest in order', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [item({ catalogId: 'pull-up' })]),
      session('s2', '2026-01-02T00:00:00.000Z', [
        item({ catalogId: 'push-up', exerciseName: 'Push-up' }),
      ]),
      session('s3', '2026-01-03T00:00:00.000Z', [
        item({ catalogId: 'deadlift', exerciseName: 'Deadlift' }),
      ]),
    ])

    const ordered = orderProgressByFavorites(progress, (key) => key === 'pull-up')

    expect(ordered.map((exercise) => exercise.key)).toEqual(['pull-up', 'deadlift', 'push-up'])
  })
})

describe('assisted exercises', () => {
  const assistedSet = (value: number, weightKg: number) =>
    item({
      catalogId: 'assisted-pull-up-machine',
      exerciseName: 'Assisted pull-up machine',
      actual: { value, weightKg, rpe: null, durationSeconds: null },
    })

  it('counts the least help as the best, with no estimated 1RM', () => {
    const progress = only(
      buildExerciseProgress([
        session('a', '2026-01-01T00:00:00.000Z', [assistedSet(8, 40), assistedSet(8, 35)]),
        session('b', '2026-01-08T00:00:00.000Z', [assistedSet(6, 30), assistedSet(0, 10)]),
      ]),
    )

    expect(progress).toMatchObject({
      assisted: true,
      bestWeightKg: 30,
      bestWeightValue: 6,
      bestOneRepMaxKg: null,
    })
    expect(series(progress)).toEqual(['weight', 35, 30])
    expect(isTrackableProgress(progress)).toBe(true)
  })
})
