// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { PerformedItem, WorkoutSession } from './routines'
import { buildTrainingSummary } from './trainingSummary'

const now = new Date('2026-12-26T12:00:00.000Z')

function item(catalogId: string | null, value: number, weightKg: number | null): PerformedItem {
  return {
    blockId: 'b',
    exerciseName: catalogId ?? 'My press',
    catalogId,
    roundIndex: 0,
    setIndex: 0,
    side: null,
    target: { metric: 'reps', value, weightKg, rpe: null },
    actual: { value, weightKg, rpe: null, durationSeconds: null },
    completedAt: '2026-12-20T10:00:00.000Z',
  }
}

function session(finishedAt: string, items: PerformedItem[]): WorkoutSession {
  return {
    id: finishedAt,
    routineId: 'r',
    routineName: 'Secret name',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 1800,
    prescription: [],
    items,
    plan: null,
    notes: 'Private note',
  }
}

describe('buildTrainingSummary', () => {
  it('gives the best set of the last time, most repeated exercises first', () => {
    const summary = buildTrainingSummary(
      [
        session('2026-12-10T10:00:00.000Z', [item('back-squat', 5, 100)]),
        session('2026-12-20T10:00:00.000Z', [
          item(null, 10, 20),
          item('back-squat', 8, 60),
          item('back-squat', 5, 80),
          item('back-squat', 6, 80),
        ]),
        session('2026-01-01T10:00:00.000Z', [item('deadlift', 5, 140)]),
      ],
      ['pull-up'],
      now,
    )

    expect(summary).toBe(
      [
        '- Workouts in the last 8 weeks: 2',
        '- Best set of the last time, by exercise:',
        '  - back-squat: 6 reps with 80 kg',
        '  - my press: 10 reps with 20 kg',
        '- Favorite exercises: pull-up',
      ].join('\n'),
    )
  })

  it('has nothing to tell without recent training or favorites', () => {
    expect(buildTrainingSummary([], [], now)).toBeNull()
  })
})
