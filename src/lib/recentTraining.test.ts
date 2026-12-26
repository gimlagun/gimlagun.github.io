// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { recentTraining } from './recentTraining'
import type { PerformedItem, WorkoutSession } from './routines'

const now = new Date(2026, 5, 15, 0, 10)

function item(
  catalogId: string | null,
  completedAt: Date,
  value: number | null = 8,
): PerformedItem {
  return {
    blockId: 'block',
    exerciseName: catalogId ?? 'Mine',
    catalogId,
    roundIndex: 0,
    setIndex: 0,
    side: null,
    target: { metric: 'reps', value: 8, weightKg: null },
    actual: { value, weightKg: null, rpe: null, durationSeconds: null },
    completedAt: completedAt.toISOString(),
  }
}

function session(
  items: PerformedItem[],
  prescription: WorkoutSession['prescription'] = [],
): WorkoutSession {
  return {
    id: 'session',
    routineId: 'routine',
    routineName: 'Routine',
    startedAt: now.toISOString(),
    finishedAt: now.toISOString(),
    durationSeconds: 60,
    prescription,
    items,
    plan: null,
    notes: '',
  }
}

describe('recentTraining', () => {
  it('counts calendar days, not hours', () => {
    const recent = recentTraining(
      [session([item('back-squat', new Date(2026, 5, 14, 23, 50))])],
      now,
    )

    expect(recent).toEqual({ lower: 1 })
  })

  it('keeps the latest day of each region', () => {
    const recent = recentTraining(
      [
        session([item('bench-press', new Date(2026, 5, 10, 12))]),
        session([item('bench-press', new Date(2026, 5, 13, 12))]),
      ],
      now,
    )

    expect(recent).toEqual({ push: 2 })
  })

  it('ignores what was not performed, custom exercises and the future', () => {
    const recent = recentTraining(
      [
        session([
          item('back-squat', now, 0),
          item(null, now),
          item('bench-press', new Date(2026, 5, 16, 12)),
        ]),
        session([]),
      ],
      now,
    )

    expect(recent).toEqual({})
  })

  it('finds the exercise of an interval in the prescription', () => {
    const recent = recentTraining(
      [
        session(
          [item(null, now)],
          [
            {
              id: 'block',
              kind: 'interval',
              name: 'Squats',
              catalogId: 'back-squat',
              rounds: 1,
              work: { metric: 'time', value: 30 },
              restSeconds: 0,
            },
          ],
        ),
      ],
      now,
    )

    expect(recent).toEqual({ lower: 0 })
  })
})
