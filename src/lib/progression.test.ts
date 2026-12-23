import { describe, expect, it } from 'vitest'
import { buildExerciseProgress, estimateOneRepMax, exerciseKey } from './progression'
import type { PerformedItem, WorkoutSession } from './routines'

function item(overrides: Partial<PerformedItem> = {}): PerformedItem {
  return {
    blockId: 'block-1',
    exerciseName: 'Pull-up',
    catalogId: 'pull-up',
    roundIndex: 0,
    setIndex: 0,
    target: { metric: 'reps', value: 8, weightKg: null },
    actual: { value: 8, weightKg: null },
    completedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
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
  }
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
})

describe('buildExerciseProgress', () => {
  it('merges one catalog exercise across sessions and display names', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [item({ exerciseName: 'Pull-up' })]),
      session('s2', '2026-01-02T00:00:00.000Z', [
        item({ exerciseName: 'Dominada', actual: { value: 10, weightKg: null } }),
      ]),
    ])

    expect(progress).toHaveLength(1)
    expect(progress[0]).toMatchObject({
      key: 'pull-up',
      name: 'Dominada',
      metric: 'reps',
      bestValue: 10,
      totalSets: 2,
      volumeKg: 0,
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

  it('tracks volume and estimated 1RM for weighted sets', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: 10, weightKg: 20 } }),
        item({ setIndex: 1, actual: { value: 8, weightKg: 25 } }),
      ]),
    ])

    expect(progress[0]?.volumeKg).toBe(10 * 20 + 8 * 25)
    expect(progress[0]?.bestOneRepMaxKg).toBeCloseTo(25 * (1 + 8 / 30))
    expect(progress[0]?.sessions[0]?.trend).toBeCloseTo(25 * (1 + 8 / 30))
  })

  it('keeps holds on their best duration', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({
          catalogId: 'hollow-hold',
          exerciseName: 'Hollow hold',
          target: { metric: 'time', value: 45, weightKg: null },
          actual: { value: 50, weightKg: null },
        }),
      ]),
    ])

    expect(progress[0]).toMatchObject({ metric: 'time', bestValue: 50, volumeKg: 0 })
    expect(progress[0]?.sessions[0]?.trend).toBe(50)
  })

  it('ignores sets logged under an older metric', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({
          target: { metric: 'time', value: 60, weightKg: null },
          actual: { value: 60, weightKg: null },
        }),
      ]),
      session('s2', '2026-01-02T00:00:00.000Z', [item({ actual: { value: 10, weightKg: null } })]),
    ])

    expect(progress[0]?.metric).toBe('reps')
    expect(progress[0]?.sessions).toHaveLength(1)
    expect(progress[0]?.sessions[0]?.sessionId).toBe('s2')
  })

  it('counts sets with no logged value but leaves their best empty', () => {
    const progress = buildExerciseProgress([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: null, weightKg: null } }),
      ]),
    ])

    expect(progress[0]?.totalSets).toBe(1)
    expect(progress[0]?.bestValue).toBeNull()
    expect(progress[0]?.sessions[0]?.trend).toBe(0)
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
