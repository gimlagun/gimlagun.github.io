// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { longestRunSeconds, runLimitSeconds } from './runs'
import type { PerformedItem, WorkoutSession } from './routines'

const now = new Date(2026, 5, 30, 12)

function run(
  daysAgo: number,
  seconds: number[],
  catalogId = 'running',
  actual: Partial<PerformedItem['actual']> = {},
): WorkoutSession {
  const at = new Date(2026, 5, 30 - daysAgo, 12).toISOString()
  return {
    id: `${daysAgo}`,
    routineId: 'routine',
    routineName: 'Run',
    startedAt: at,
    finishedAt: at,
    durationSeconds: 60,
    prescription: [],
    items: seconds.map((value, setIndex) => ({
      blockId: 'block',
      exerciseName: catalogId,
      catalogId,
      roundIndex: 0,
      setIndex,
      side: null,
      target: { metric: 'time', value, weightKg: null, rpe: null },
      actual: { value, weightKg: null, rpe: null, durationSeconds: null, ...actual },
      completedAt: at,
    })),
    plan: null,
    notes: '',
  }
}

describe('the longest run', () => {
  it('adds up the running of a session, in the last 30 days', () => {
    expect(longestRunSeconds([], now)).toBe(0)
    expect(longestRunSeconds([run(2, [600, 900]), run(9, [1200]), run(31, [3600])], now)).toBe(1500)
    expect(longestRunSeconds([run(30, [3600])], now)).toBe(3600)
  })

  it('leaves out other cardio and what was not done, and takes the time of a distance', () => {
    expect(longestRunSeconds([run(1, [1800], 'walking')], now)).toBe(0)
    expect(longestRunSeconds([run(1, [1800], 'running', { value: 0 })], now)).toBe(0)
    expect(
      longestRunSeconds([run(1, [5000], 'running', { value: 5000, durationSeconds: 1700 })], now),
    ).toBe(1700)
  })
})

describe('the longest run to suggest', () => {
  it('is a tenth more than the longest, in whole minutes', () => {
    expect(runLimitSeconds(40 * 60, [])).toBe(44 * 60)
    expect(runLimitSeconds(50 * 60, ['running'])).toBe(55 * 60)
  })

  it('starts at half an hour, or more for who says that they run', () => {
    expect(runLimitSeconds(0, [])).toBe(30 * 60)
    expect(runLimitSeconds(10 * 60, ['tennis'])).toBe(30 * 60)
    expect(runLimitSeconds(0, ['running'])).toBe(45 * 60)
  })
})
