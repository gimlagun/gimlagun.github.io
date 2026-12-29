import { exerciseCatalogId, exerciseName } from './exerciseRef'
import { exerciseKey, isAssistedKey } from './progression'
import type { Exercise } from './blockModel'
import type { PerformedItem, WorkoutSession } from './routines'

export type LastPerformance = {
  finishedAt: string
  sets: PerformedItem[]
}

type ExerciseIdentity = Pick<Exercise, 'ref'>

/** One dated batch of performed items: a workout session or a logged result. */
export type PerformanceSource = Pick<WorkoutSession, 'finishedAt' | 'items'>

/** Catalog id wins when both sides have one, so renamed exercises keep their history. */
export function matchesExercise(
  item: PerformedItem,
  exercise: ExerciseIdentity,
  language: string,
): boolean {
  const catalogId = exerciseCatalogId(exercise.ref)
  if (catalogId !== null && typeof item.catalogId === 'string') {
    return item.catalogId === catalogId
  }

  return item.exerciseName === exerciseName(exercise.ref, language)
}

/** Most recent completed sets for an exercise, across all saved sessions and logged results. */
export function lastPerformedSets(
  sources: PerformanceSource[],
  exercise: ExerciseIdentity,
  language: string,
): LastPerformance | null {
  const sorted = [...sources].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))

  for (const source of sorted) {
    const sets = source.items.filter((item) => matchesExercise(item, exercise, language))
    if (sets.length > 0) {
      return { finishedAt: source.finishedAt, sets }
    }
  }

  return null
}

export type HistoryStats = {
  workouts: number
  totalSeconds: number
  volumeKg: number
  distanceMeters: number
}

export function summarizeSessions(sessions: WorkoutSession[]): HistoryStats {
  return sessions.reduce<HistoryStats>(
    (stats, session) => {
      stats.workouts += 1
      stats.totalSeconds += session.durationSeconds

      for (const item of session.items) {
        if (item.actual.value === null) {
          continue
        }

        if (
          item.target.metric === 'reps' &&
          item.actual.weightKg !== null &&
          !isAssistedKey(exerciseKey(item))
        ) {
          stats.volumeKg += item.actual.value * item.actual.weightKg
        }

        if (item.target.metric === 'distance') {
          stats.distanceMeters += item.actual.value
        }
      }

      return stats
    },
    { workouts: 0, totalSeconds: 0, volumeKg: 0, distanceMeters: 0 },
  )
}
