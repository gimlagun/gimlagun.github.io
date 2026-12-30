import { exerciseCatalogById } from '@/data/exercises'
import { explosiveIds } from './nextStep'
import { bestWeight, estimateOneRepMax, exerciseKey, isAssistedKey } from './progression'
import type { Metric, PerformedItem, WorkoutSession } from './routines'

/**
 * What went better in a session (`docs/workout-model.md`, "What improved"). A `record` beats every
 * earlier time; the others beat the last one.
 */
export type Improvement = { key: string; name: string } & (
  | { kind: 'recordWeight' | 'recordHelp' | 'recordMax'; weightKg: number }
  | { kind: 'recordAmount'; metric: Metric; amount: number }
  /** `changeKg` more weight, or less help. */
  | { kind: 'weight' | 'help'; weightKg: number; changeKg: number }
  /** `change` more in total at the same weight; for each side with `perSide`. */
  | {
      kind: 'amount'
      metric: Metric
      change: number
      perSide: boolean
      weightKg: number | null
      assisted: boolean
    }
)

/** An earlier session, or a result logged by hand. */
export type EarlierResults = Pick<WorkoutSession, 'finishedAt' | 'items'> & { routineId?: string }

export const MAX_IMPROVEMENTS = 3
/** Smaller differences are only rounding between kilograms and pounds. */
const ROUNDING_KG = 0.1
/** With fewer earlier times, beating them all is just doing better than last time. */
const TIMES_FOR_RECORD = 2

/** Stretches are not trained with more of them, and cardio has its pace and its own times. */
function canImprove(key: string): boolean {
  const pattern = exerciseCatalogById.get(key)?.pattern
  return pattern !== 'mobility' && pattern !== 'cardio'
}

type DoneItem = PerformedItem & { actual: { value: number } }

function isDone(item: PerformedItem): item is DoneItem {
  return item.actual.value !== null && item.actual.value > 0
}

/** The weight of a set. Zero means none, unless it is help: then it is the best there is. */
function weightOf(item: PerformedItem, assisted: boolean): number | null {
  return assisted ? item.actual.weightKg : item.actual.weightKg || null
}

function topWeight(items: readonly PerformedItem[], assisted: boolean): number | null {
  return bestWeight(
    items.flatMap((item) => weightOf(item, assisted) ?? []),
    assisted,
  )
}

function bestOneRepMax(items: readonly DoneItem[]): number {
  return Math.max(
    0,
    ...items.map(({ actual }) => estimateOneRepMax(actual.value, actual.weightKg ?? 0) ?? 0),
  )
}

function groupByExercise(items: readonly PerformedItem[]): Map<string, PerformedItem[]> {
  const groups = new Map<string, PerformedItem[]>()
  for (const item of items) {
    const key = exerciseKey(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return groups
}

const joined = (values: Iterable<string>) => [...new Set(values)].sort().join()
const sidesOf = (items: readonly PerformedItem[]) => joined(items.map(({ side }) => side ?? ''))
const blocksOf = (items: readonly PerformedItem[]) => joined(items.map(({ blockId }) => blockId))

/** Everything done at a weight. With two sides, what the weaker one did. */
function amountAt(items: readonly DoneItem[], weightKg: number | null, assisted: boolean): number {
  const totals = new Map(items.map(({ side }) => [side, 0]))
  for (const item of items) {
    const weight = weightOf(item, assisted)
    const same =
      weight === null || weightKg === null
        ? weight === weightKg
        : Math.abs(weight - weightKg) < ROUNDING_KG
    if (same) {
      totals.set(item.side, (totals.get(item.side) ?? 0) + item.actual.value)
    }
  }
  return Math.min(...totals.values())
}

type ImprovementRecord = Extract<Improvement, { kind: `record${string}` }>

function findRecord(
  key: string,
  name: string,
  metric: Metric,
  now: readonly DoneItem[],
  /** The sets of each earlier time, confirmed or not: a doubtful one is still a mark to beat. */
  before: readonly DoneItem[][],
): ImprovementRecord | null {
  const assisted = isAssistedKey(key)
  const weightKg = topWeight(now, assisted)
  const weighted = before.filter((items) => topWeight(items, assisted) !== null)

  if (weightKg === null) {
    const best = Math.max(...now.map(({ actual }) => actual.value))
    const beaten = before.flat().every(({ actual }) => actual.value < best)
    return weighted.length === 0 &&
      before.length >= TIMES_FOR_RECORD &&
      beaten &&
      !explosiveIds.has(key)
      ? { key, name, kind: 'recordAmount', metric, amount: best }
      : null
  }

  const past = weighted.flat()
  const mark = topWeight(past, assisted)
  if (mark === null || weighted.length < TIMES_FOR_RECORD) {
    return null
  }
  if (assisted) {
    return mark - weightKg >= ROUNDING_KG ? { key, name, kind: 'recordHelp', weightKg } : null
  }
  if (weightKg - mark >= ROUNDING_KG) {
    return { key, name, kind: 'recordWeight', weightKg }
  }

  // Long sets give no estimate, so they are not a time to beat here.
  const maxes = weighted.map(bestOneRepMax).filter((max) => max > 0)
  const max = metric === 'reps' && !explosiveIds.has(key) ? bestOneRepMax(now) : 0
  return maxes.length >= TIMES_FOR_RECORD && max - Math.max(...maxes) >= ROUNDING_KG
    ? { key, name, kind: 'recordMax', weightKg: max }
    : null
}

function compareWithLast(
  key: string,
  name: string,
  metric: Metric,
  now: readonly DoneItem[],
  last: readonly DoneItem[],
  sameRoutine: boolean,
): Improvement | null {
  const assisted = isAssistedKey(key)
  const weightKg = topWeight(now, assisted)
  const lastWeight = topWeight(last, assisted)

  if (weightKg !== null && lastWeight !== null) {
    const changeKg = assisted ? lastWeight - weightKg : weightKg - lastWeight
    if (changeKg >= ROUNDING_KG) {
      return { key, name, kind: assisted ? 'help' : 'weight', weightKg, changeKg }
    }
    if (changeKg <= -ROUNDING_KG) {
      return null
    }
  } else if (weightKg !== lastWeight) {
    return null
  }

  // More sets in another routine are not an improvement. In the same block they are: a set that
  // was skipped the last time, or one more round of an AMRAP.
  const comparable =
    sidesOf(now) === sidesOf(last) &&
    (now.length === last.length || (sameRoutine && blocksOf(now) === blocksOf(last)))
  if (!comparable || explosiveIds.has(key)) {
    return null
  }

  const lastAmount = amountAt(last, lastWeight, assisted)
  const change = amountAt(now, weightKg, assisted) - lastAmount
  return lastAmount > 0 && change > 0
    ? {
        key,
        name,
        kind: 'amount',
        metric,
        change,
        perSide: now.some(({ side }) => side !== null),
        weightKg,
        assisted,
      }
    : null
}

/**
 * The best news of a session, at most three and one per exercise: records first, then more weight,
 * then more reps or time. Empty when nothing went better.
 */
export function sessionImprovements(
  session: WorkoutSession,
  earlier: readonly EarlierResults[],
): Improvement[] {
  const past = earlier
    .filter(({ finishedAt }) => finishedAt < session.finishedAt)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
    .map((source) => ({ source, groups: groupByExercise(source.items) }))

  const found = [...groupByExercise(session.items)].flatMap(([key, items]): Improvement[] => {
    const now = items.filter(isDone).filter(({ confirmed }) => confirmed === true)
    const [first] = now
    if (!first || !canImprove(key)) {
      return []
    }

    const { metric } = first.target
    if (now.some(({ target }) => target.metric !== metric)) {
      return []
    }

    const times = past.flatMap(({ source, groups }) => {
      const all = groups.get(key)
      return all ? [{ source, all }] : []
    })
    const sameMetric = times
      .map(({ all }) => all.filter(isDone).filter(({ target }) => target.metric === metric))
      .filter(({ length }) => length > 0)
    const record = findRecord(key, first.exerciseName, metric, now, sameMetric)
    if (record) {
      return [record]
    }

    // Only the last time counts as "last time": with a set in doubt there is nothing to compare.
    const [last] = times
    const trusted = last?.all.every(
      ({ confirmed, actual, target }) =>
        confirmed === true && actual.value !== null && target.metric === metric,
    )
    const lastDone = last?.all.filter(isDone) ?? []
    const better =
      last && trusted && lastDone.length > 0
        ? compareWithLast(
            key,
            first.exerciseName,
            metric,
            now,
            lastDone,
            last.source.routineId === session.routineId,
          )
        : null
    return better ? [better] : []
  })

  const rank = ({ kind }: Improvement) =>
    kind.startsWith('record') ? 0 : kind === 'amount' ? 2 : 1
  return found.sort((a, b) => rank(a) - rank(b)).slice(0, MAX_IMPROVEMENTS)
}

export type RecentRecord = { record: ImprovementRecord; finishedAt: string }

/**
 * The records set from `since` on, the newest first and one per exercise. When the best of an
 * exercise is in doubt it has none, so that this never contradicts its best on `/progress`.
 */
export function recentRecords(results: readonly EarlierResults[], since: Date): RecentRecord[] {
  const times = new Map<string, { finishedAt: string; items: PerformedItem[] }[]>()
  const byDate = [...results].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt))
  for (const { finishedAt, items } of byDate) {
    for (const [key, group] of groupByExercise(items)) {
      times.set(key, [...(times.get(key) ?? []), { finishedAt, items: group }])
    }
  }

  const start = since.toISOString()
  return [...times]
    .flatMap(([key, all]): RecentRecord[] => {
      const latest = all.at(-1)?.items[0]
      if (!latest || !canImprove(key)) {
        return []
      }

      const { metric } = latest.target
      const done = all
        .map(({ finishedAt, items }) => ({
          finishedAt,
          items: items.filter(isDone).filter(({ target }) => target.metric === metric),
        }))
        .filter(({ items }) => items.length > 0)

      for (let index = done.length - 1; index >= 0; index -= 1) {
        const time = done[index]
        if (!time || time.finishedAt < start) {
          return []
        }

        const before = done.slice(0, index).map(({ items }) => items)
        const recordOf = (items: readonly DoneItem[]) =>
          findRecord(key, latest.exerciseName, metric, items, before)
        // The last time that beat the others holds the best, confirmed or not.
        if (recordOf(time.items)) {
          const confirmed = time.items.filter((item) => item.confirmed === true)
          const record = confirmed.length > 0 ? recordOf(confirmed) : null
          return record ? [{ record, finishedAt: time.finishedAt }] : []
        }
      }
      return []
    })
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
}
