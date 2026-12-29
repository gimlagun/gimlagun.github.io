import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { blockExercises } from '../blocks'
import type { Routine, SetEntry, WorkoutSession } from '../routines'
import { buildSession, initialEntries } from '../workout'

/** Old data for the tests of the upgrade: the library as routines, and workouts finished on them. */

export const START = Date.UTC(2025, 2, 1, 10, 0, 0)

/** Every routine of the library, saved as a user's routine of the old model. */
export function libraryAsSaved(language = 'en'): Routine[] {
  return defaultRoutines.map((library, index) => ({
    ...createRoutineFromDefault(library, language),
    id: `saved-${library.id}`,
    libraryRoutineId: index % 2 === 0 ? library.id : null,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-02-01T00:00:00.000Z',
  }))
}

/** Every set of the routine done, one second apart, as `buildSession` freezes it. */
export function finishedOn(routine: Routine, id = `session-${routine.id}`): WorkoutSession {
  const entries = initialEntries(routine)
  let clock = START

  for (const block of routine.blocks) {
    if (block.kind === 'amrap') {
      entries[block.id] = [0, 1].map(() => entry(null, null, (clock += 1000)))
      continue
    }

    const keys = block.kind === 'interval' || block.kind === 'emom' ? [block.id] : null
    for (const key of keys ?? blockExercises(block).map((exercise) => exercise.id)) {
      entries[key] = (entries[key] ?? []).map((existing, index) => ({
        ...existing,
        done: true,
        completedAt: (clock += 1000),
        weightKg: existing.weightKg === null ? null : existing.weightKg + (index % 2),
        rpe: index % 3 === 0 ? 8 : null,
        durationSeconds: block.kind === 'interval' ? 61 : null,
        confirmed: index % 2 === 0,
      }))
    }
  }

  return {
    ...buildSession({
      routine,
      entries,
      startedAt: START,
      finishedAt: clock,
      durationSeconds: 1800,
      plan: null,
      language: 'en',
      blockSeconds: () => 123.4,
    }),
    id,
  }
}

function entry(value: number | null, weightKg: number | null, completedAt: number): SetEntry {
  return {
    value,
    weightKg,
    done: true,
    completedAt,
    side: null,
    rpe: null,
    durationSeconds: null,
  }
}
