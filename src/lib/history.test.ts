import { describe, expect, it } from 'vitest'
import { lastPerformedSets, summarizeSessions } from './history'
import type { Metric, PerformedItem, WorkoutSession } from './routines'

function item(
  exerciseName: string,
  value: number,
  weightKg: number | null,
  metric: Metric = 'reps',
): PerformedItem {
  return {
    blockId: 'block-1',
    exerciseName,
    roundIndex: 0,
    setIndex: 0,
    target: { metric, value, weightKg },
    actual: { value, weightKg },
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

    const result = lastPerformedSets([older, newer], 'Bench press')

    expect(result?.sets).toHaveLength(1)
    expect(result?.sets[0]?.actual.weightKg).toBe(45)
    expect(result?.finishedAt).toBe('2026-02-01T00:00:00.000Z')
  })

  it('returns null when the exercise has never been performed', () => {
    expect(lastPerformedSets([], 'Deadlift')).toBeNull()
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
