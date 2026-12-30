import { catalogIdForName } from './exerciseRef'
import type { Metric, PerformedItem } from './routines'
import { exerciseCatalogById } from '@/data/exercises'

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

/** Whether the weight logged for an exercise is help, such as on an assisted pull-up machine. */
export function isAssistedKey(key: string): boolean {
  return exerciseCatalogById.get(key)?.assisted ?? false
}

/** The best of some weights: the heaviest, or the least help when the weight is assistance. */
export function bestWeight(weights: readonly number[], assisted: boolean): number | null {
  if (weights.length === 0) {
    return null
  }

  return assisted ? Math.min(...weights) : Math.max(...weights)
}

/** Estimates from longer sets are poor (`docs/workout-model.md`, "The exercises of Progress"). */
const MAX_REPS_FOR_ESTIMATE = 10

/**
 * Epley estimate of a one-rep max from a set's reps and added weight. A single is its own maximum,
 * and a set that is too long, or without a weight, says nothing.
 */
export function estimateOneRepMax(reps: number, weightKg: number): number | null {
  if (reps <= 0 || reps > MAX_REPS_FOR_ESTIMATE || weightKg <= 0) {
    return null
  }

  return reps <= 1 ? weightKg : weightKg * (1 + reps / 30)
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
  /** False when the clock logged every set as planned and nobody confirmed one. */
  confirmed: boolean
} & ProgressBests

export type ProgressBests = {
  bestValue: number | null
  /** The heaviest, or the least help when assisted. Zero is no weight, unless it is help. */
  bestWeightKg: number | null
  /** The most done in one set at `bestWeightKg`. */
  bestWeightValue: number | null
  bestOneRepMaxKg: number | null
}

export type ExerciseProgress = {
  key: string
  name: string
  metric: Metric
  /** Weights are help: the best is the lowest, and they add no estimated 1RM. */
  assisted: boolean
  /** Newest first. */
  sessions: SessionExerciseProgress[]
  totalSets: number
  lastPerformedAt: string
} & ProgressBests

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

function bestsOf(parts: readonly ProgressBests[], assisted: boolean): ProgressBests {
  const bestWeightKg = bestWeight(
    parts.flatMap((part) => part.bestWeightKg ?? []),
    assisted,
  )

  return {
    bestValue: maxOf(parts.map((part) => part.bestValue)),
    bestWeightKg,
    bestWeightValue:
      bestWeightKg === null
        ? null
        : maxOf(
            parts
              .filter((part) => part.bestWeightKg === bestWeightKg)
              .map((part) => part.bestWeightValue),
          ),
    bestOneRepMaxKg: maxOf(parts.map((part) => part.bestOneRepMaxKg)),
  }
}

/** What one set says. Without a single rep it says nothing about the weight. */
function setBests(
  { value, weightKg }: ProgressSet,
  metric: Metric,
  assisted: boolean,
): ProgressBests {
  const weight = value !== null && value > 0 ? (assisted ? weightKg : weightKg || null) : null

  return {
    bestValue: value,
    bestWeightKg: weight,
    bestWeightValue: weight === null ? null : value,
    bestOneRepMaxKg:
      !assisted && metric === 'reps' && value !== null && weight !== null
        ? estimateOneRepMax(value, weight)
        : null,
  }
}

function totalsOf(sessions: SessionExerciseProgress[], assisted: boolean) {
  return {
    sessions,
    totalSets: sessions.reduce((sum, { setCount }) => sum + setCount, 0),
    ...bestsOf(sessions, assisted),
  }
}

/** The same exercise with only what was done from `since` on, an ISO instant or '' for all. */
export function progressSince(exercise: ExerciseProgress, since: string): ExerciseProgress {
  const sessions = exercise.sessions.filter(({ finishedAt }) => finishedAt >= since)
  return { ...exercise, ...totalsOf(sessions, exercise.assisted) }
}

export type ProgressSeries = {
  kind: 'oneRepMax' | 'weight' | 'value'
  /** Oldest first. */
  points: { at: string; value: number; confirmed: boolean }[]
}

/**
 * The one number to follow through the sessions, never mixed with another: the estimated max when
 * every session with a weight has one, else the weight, or what was done with it while it stays the
 * same. Without weights, the best set.
 */
export function progressSeries({
  sessions,
  bestWeightKg,
}: Pick<ExerciseProgress, 'sessions' | 'bestWeightKg'>): ProgressSeries {
  const series = (
    kind: ProgressSeries['kind'],
    pick: (session: SessionExerciseProgress) => number | null,
  ): ProgressSeries => ({
    kind,
    points: sessions
      .flatMap((session) => {
        const value = pick(session)
        return value === null
          ? []
          : [{ at: session.finishedAt, value, confirmed: session.confirmed }]
      })
      .reverse(),
  })

  if (bestWeightKg === null) {
    return series('value', ({ bestValue }) => bestValue || null)
  }

  const weighted = sessions.filter((session) => session.bestWeightKg !== null)
  if (weighted.every(({ bestOneRepMaxKg }) => bestOneRepMaxKg !== null)) {
    return series('oneRepMax', ({ bestOneRepMaxKg }) => bestOneRepMaxKg)
  }

  return weighted.some((session) => session.bestWeightKg !== bestWeightKg)
    ? series('weight', (session) => session.bestWeightKg)
    : series('value', ({ bestWeightValue }) => bestWeightValue)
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
    const bySession = new Map<
      string,
      { session: ProgressSource; sets: ProgressSet[]; confirmed: boolean }
    >()
    const assisted = isAssistedKey(key)

    for (const { item, session } of group.items) {
      // Only sets with the most recently used metric count, so switching an
      // exercise between reps and time never mixes both in one series.
      if (item.target.metric !== group.metric) {
        continue
      }

      const entry = bySession.get(session.id) ?? { session, sets: [], confirmed: false }
      entry.sets.push({ value: item.actual.value, weightKg: item.actual.weightKg })
      // Sessions from before `confirmed` never asked, so they are not in doubt here.
      entry.confirmed ||= item.confirmed !== false
      bySession.set(session.id, entry)
    }

    const sessions = [...bySession.values()]
      .reverse()
      .map(({ session, sets, confirmed }): SessionExerciseProgress => ({
        sessionId: session.id,
        finishedAt: session.finishedAt,
        setCount: sets.length,
        sets,
        confirmed,
        ...bestsOf(
          sets.map((set) => setBests(set, group.metric, assisted)),
          assisted,
        ),
      }))

    result.push({
      key,
      name: group.name,
      metric: group.metric,
      assisted,
      lastPerformedAt: sessions[0]?.finishedAt ?? '',
      ...totalsOf(sessions, assisted),
    })
  }

  return result.sort((a, b) => b.lastPerformedAt.localeCompare(a.lastPerformedAt))
}

/**
 * Whether an exercise has something worth tracking: a loaded or assisted best, or at
 * least two sessions with a logged value so there is a trend to compare.
 */
export function isTrackableProgress(exercise: ExerciseProgress): boolean {
  if (exercise.bestWeightKg !== null) {
    return true
  }

  return exercise.sessions.filter(({ bestValue }) => (bestValue ?? 0) > 0).length >= 2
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
