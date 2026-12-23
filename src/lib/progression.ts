import { catalogIdForName } from './exerciseRef'
import type { Metric, PerformedItem } from './routines'

/**
 * Stable key for one exercise across sessions: the catalog id when the
 * exercise came from the catalog or is typed with its exact catalog name, a
 * normalized name otherwise.
 */
export function exerciseKey(item: Pick<PerformedItem, 'catalogId' | 'exerciseName'>): string {
  return (
    item.catalogId ??
    catalogIdForName(item.exerciseName) ??
    `name:${item.exerciseName.trim().toLowerCase()}`
  )
}

/** Epley estimate of a one-rep max from a set's reps and added weight. */
export function estimateOneRepMax(reps: number, weightKg: number): number {
  return weightKg * (1 + reps / 30)
}

/** One set as it was performed, so progress can list the series behind a summary. */
export type ProgressSet = {
  value: number | null
  weightKg: number | null
}

export type SessionExerciseProgress = {
  sessionId: string
  finishedAt: string
  setCount: number
  /** Every set that fed this summary, in the order it was recorded. */
  sets: ProgressSet[]
  totalValue: number
  volumeKg: number
  bestValue: number | null
  bestWeightKg: number | null
  bestOneRepMaxKg: number | null
  /** The single number plotted per session: estimated 1RM when weighted, the best value otherwise. */
  trend: number
}

export type ExerciseProgress = {
  key: string
  name: string
  metric: Metric
  /** Newest first. */
  sessions: SessionExerciseProgress[]
  bestValue: number | null
  bestWeightKg: number | null
  bestOneRepMaxKg: number | null
  volumeKg: number
  totalSets: number
  lastPerformedAt: string
}

/**
 * Anything one dated batch of performed items: a finished workout session or
 * a result logged by hand. Only these fields feed progress.
 */
export type ProgressSource = {
  id: string
  finishedAt: string
  items: PerformedItem[]
}

type ItemWithSession = { item: PerformedItem; session: ProgressSource }

function maxOf(values: (number | null)[]): number | null {
  return values.reduce<number | null>(
    (max, value) => (value === null ? max : Math.max(max ?? value, value)),
    null,
  )
}

/**
 * Rolls every saved session and logged result up per exercise. Items are
 * grouped by `exerciseKey`, so one catalog exercise keeps a single history
 * even when its display name changes between routines or languages.
 */
export function buildExerciseProgress(sources: ProgressSource[]): ExerciseProgress[] {
  const chronological = [...sources].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
  const groups = new Map<string, { name: string; metric: Metric; items: ItemWithSession[] }>()

  for (const session of chronological) {
    for (const item of session.items) {
      const key = exerciseKey(item)
      const group = groups.get(key)

      if (group) {
        group.name = item.exerciseName
        group.metric = item.target.metric
        group.items.push({ item, session })
      } else {
        groups.set(key, {
          name: item.exerciseName,
          metric: item.target.metric,
          items: [{ item, session }],
        })
      }
    }
  }

  const result: ExerciseProgress[] = []

  for (const [key, group] of groups) {
    const bySession = new Map<string, SessionExerciseProgress>()

    for (const { item, session } of group.items) {
      // Only sets with the most recently used metric count, so switching an
      // exercise between reps and time never mixes both in one series.
      if (item.target.metric !== group.metric) {
        continue
      }

      let summary = bySession.get(session.id)

      if (!summary) {
        summary = {
          sessionId: session.id,
          finishedAt: session.finishedAt,
          setCount: 0,
          sets: [],
          totalValue: 0,
          volumeKg: 0,
          bestValue: null,
          bestWeightKg: null,
          bestOneRepMaxKg: null,
          trend: 0,
        }
        bySession.set(session.id, summary)
      }

      summary.setCount += 1
      summary.sets.push({
        value: item.actual.value,
        weightKg: item.actual.weightKg,
      })

      const value = item.actual.value
      if (value === null) {
        continue
      }

      summary.totalValue += value
      summary.bestValue = Math.max(summary.bestValue ?? value, value)

      const weight = item.actual.weightKg
      if (weight === null) {
        continue
      }

      summary.bestWeightKg = Math.max(summary.bestWeightKg ?? weight, weight)

      if (group.metric === 'reps') {
        summary.volumeKg += value * weight

        if (weight > 0 && value > 0) {
          const oneRepMax = estimateOneRepMax(value, weight)
          summary.bestOneRepMaxKg = Math.max(summary.bestOneRepMaxKg ?? oneRepMax, oneRepMax)
        }
      }
    }

    const ordered = [...bySession.values()]

    if (ordered.length === 0) {
      continue
    }

    for (const summary of ordered) {
      summary.trend = summary.bestOneRepMaxKg ?? summary.bestValue ?? 0
    }

    const latest = ordered.at(-1)

    result.push({
      key,
      name: group.name,
      metric: group.metric,
      sessions: [...ordered].reverse(),
      bestValue: maxOf(ordered.map((summary) => summary.bestValue)),
      bestWeightKg: maxOf(ordered.map((summary) => summary.bestWeightKg)),
      bestOneRepMaxKg: maxOf(ordered.map((summary) => summary.bestOneRepMaxKg)),
      volumeKg: ordered.reduce((sum, summary) => sum + summary.volumeKg, 0),
      totalSets: ordered.reduce((sum, summary) => sum + summary.setCount, 0),
      lastPerformedAt: latest?.finishedAt ?? '',
    })
  }

  return result.sort((a, b) => b.lastPerformedAt.localeCompare(a.lastPerformedAt))
}

/**
 * Whether an exercise has something worth tracking: a loaded best, or at
 * least two sessions with a logged value so there is a trend to compare.
 */
export function isTrackableProgress(exercise: ExerciseProgress): boolean {
  if (exercise.bestOneRepMaxKg !== null) {
    return true
  }

  return exercise.sessions.filter((session) => session.trend > 0).length >= 2
}

/**
 * Favorites first, keeping the incoming order (newest first) inside each
 * group.
 */
export function orderProgressByFavorites(
  exercises: ExerciseProgress[],
  isFavorite: (key: string) => boolean,
): ExerciseProgress[] {
  const favorites: ExerciseProgress[] = []
  const rest: ExerciseProgress[] = []

  for (const exercise of exercises) {
    if (isFavorite(exercise.key)) {
      favorites.push(exercise)
    } else {
      rest.push(exercise)
    }
  }

  return [...favorites, ...rest]
}
