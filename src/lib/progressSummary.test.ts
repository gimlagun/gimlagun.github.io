import { describe, expect, it } from 'vitest'
import { createBlock, createExercise } from './blockHelpers'
import type { Block, UntilDoneFormat } from './blockModel'
import type { LoggedResult } from './loggedResults'
import { progressSummary } from './progressSummary'
import { catalogExerciseRef, type PerformedItem, type Side, type WorkoutSession } from './routines'

// A Wednesday: the week goes from the 5th to the 11th.
const today = '2026-01-07'
const at = (day: string) => new Date(`${day}T12:00:00`).toISOString()

function sets(
  blockId: string,
  id: string,
  values: (number | null)[],
  options: { weightKg?: number; side?: Side; confirmed?: boolean } = {},
): PerformedItem[] {
  const { weightKg = null, side = null, confirmed = true } = options
  return values.map((value, index) => ({
    blockId,
    exerciseName: id,
    catalogId: id,
    roundIndex: index,
    setIndex: index,
    side,
    target: { metric: 'reps', value: 10, weightKg, rpe: null },
    actual: { value, weightKg, rpe: null, durationSeconds: null },
    completedAt: at(today),
    confirmed,
  }))
}

function session(day: string, items: PerformedItem[], prescription: Block[] = []): WorkoutSession {
  return {
    id: day,
    routineId: 'r',
    routineName: 'Routine',
    startedAt: at(day),
    finishedAt: at(day),
    durationSeconds: 1800,
    prescription,
    items,
    plan: null,
    notes: '',
  }
}

const block = (id: string, exercise: string, format: UntilDoneFormat): Block => ({
  ...createBlock(format, { exercises: [createExercise({ ref: catalogExerciseRef(exercise) })] }),
  id,
})

const logged = (day: string, values: number[], weightKg: number): LoggedResult => ({
  id: `logged-${day}`,
  exerciseName: 'Bench press',
  catalogId: 'bench-press',
  metric: 'reps',
  sets: values.map((value) => ({ value, weightKg })),
  performedAt: at(day),
  createdAt: at(day),
})

const chest = (sessions: WorkoutSession[], results: LoggedResult[] = []) =>
  progressSummary(sessions, results, today)?.volume.find(({ muscle }) => muscle === 'chest')?.sets

describe('progressSummary', () => {
  it('has nothing to say without anything recent', () => {
    expect(progressSummary([], [], today)).toBeNull()
    expect(progressSummary([session('2025-11-01', sets('b', 'bench-press', [8]))], [], today)).toBe(
      null,
    )
  })

  it('counts the workouts from Monday to Sunday', () => {
    const bench = sets('b', 'bench-press', [8])
    const summary = progressSummary(
      [session('2026-01-04', bench), session('2026-01-05', bench), session('2026-01-07', bench)],
      [],
      today,
    )
    expect(summary).toMatchObject({ workouts: 2, totalSeconds: 3600 })
    expect(progressSummary([session('2026-01-05', bench)], [], '2026-01-11')?.workouts).toBe(1)
    expect(progressSummary([session('2026-01-05', bench)], [], '2026-01-12')).toBeNull()
  })

  it('counts the sets that were done, not the planned ones', () => {
    const planned = block('b', 'bench-press', {
      kind: 'untilDone',
      rounds: 4,
      restBetweenExercises: 0,
      restBetweenRounds: 90,
    })
    expect(chest([session(today, sets('b', 'bench-press', [8, 8, 0]), [planned])])).toBe(2)
  })

  it('counts a cluster as one set, as a plan does', () => {
    const cluster = block('b', 'bench-press', {
      kind: 'untilDone',
      rounds: 4,
      restBetweenExercises: 0,
      restBetweenRounds: 15,
    })
    expect(chest([session(today, sets('b', 'bench-press', [2, 2, 2, 2]), [cluster])])).toBe(1)
  })

  it('counts the two sides of a set once', () => {
    const items = [
      ...sets('b', 'single-arm-dumbbell-row', [8, 8], { side: 'left' }),
      ...sets('b', 'single-arm-dumbbell-row', [8, 8], { side: 'right' }),
    ]
    const volume = progressSummary([session(today, items)], [], today)?.volume ?? []
    expect(volume[0]?.sets).toBe(2)
  })

  it('adds the results logged by hand to the sets, not to the workouts', () => {
    const summary = progressSummary([], [logged(today, [8, 8, 8], 60)], today)
    expect(summary?.workouts).toBe(0)
    expect(chest([], [logged(today, [8, 8, 8], 60)])).toBe(3)
  })

  describe('records', () => {
    const bench = (day: string, weightKg: number, confirmed = true) =>
      session(day, sets('b', 'bench-press', [8], { weightKg, confirmed }))
    const records = (sessions: WorkoutSession[], results: LoggedResult[] = []) =>
      progressSummary(sessions, results, today)?.records ?? []

    const earlier = [bench('2025-12-01', 50), bench('2025-12-08', 55)]

    it('keeps the newest record of an exercise, also after a lighter day', () => {
      const found = records([
        ...earlier,
        bench('2025-12-20', 60),
        bench('2025-12-27', 62.5),
        bench('2026-01-03', 55),
      ])
      expect(found).toEqual([
        {
          finishedAt: at('2025-12-27'),
          record: { key: 'bench-press', name: 'bench-press', kind: 'recordWeight', weightKg: 62.5 },
        },
      ])
    })

    it('needs two earlier times, and forgets records after 30 days', () => {
      expect(records([bench('2025-12-20', 50), bench('2025-12-27', 60)])).toEqual([])
      expect(
        records([bench('2025-10-01', 50), bench('2025-10-08', 55), bench('2025-11-01', 60)]),
      ).toEqual([])
    })

    it('says nothing when a heavier set is in doubt', () => {
      expect(
        records([...earlier, bench('2025-12-20', 60), bench('2025-12-27', 65, false)]),
      ).toEqual([])
    })

    it('counts results logged by hand', () => {
      expect(records(earlier, [logged('2025-12-30', [5], 70)])).toMatchObject([
        { record: { kind: 'recordWeight', weightKg: 70 } },
      ])
    })
  })
})
