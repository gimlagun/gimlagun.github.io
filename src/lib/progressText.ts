import type { TFunction } from 'i18next'
import { formatNumber } from './locale'
import { formatMetricValue } from './metrics'
import {
  progressSeries,
  type ExerciseProgress,
  type ProgressBests,
  type ProgressSeries,
} from './progression'
import type { Metric } from './routines'
import { toDisplayWeight, type WeightUnit } from './units'

function shownWeight(weightKg: number, unit: WeightUnit): number {
  return Math.round((toDisplayWeight(weightKg, unit) ?? weightKg) * 10) / 10
}

export function formatLoad(weightKg: number, unit: WeightUnit): string {
  return `${formatNumber(shownWeight(weightKg, unit), { maximumFractionDigits: 1 })} ${unit}`
}

/** An amount that stands alone, so reps say what they are. */
export function formatDone(metric: Metric, value: number | null, t: TFunction): string {
  return metric === 'reps' && value !== null
    ? t('workout.repCount', { count: value })
    : formatMetricValue(metric, value)
}

/** The heaviest weight, or the least help. Without one, the most in one set. */
export function bestLabel(metric: Metric, best: ProgressBests, unit: WeightUnit): string {
  return best.bestWeightKg !== null
    ? formatLoad(best.bestWeightKg, unit)
    : formatMetricValue(metric, best.bestValue)
}

/** The best set in full: "8 × 62.5 kg", "12 reps". */
export function bestSetLabel(
  { metric, assisted }: Pick<ExerciseProgress, 'metric' | 'assisted'>,
  best: ProgressBests,
  unit: WeightUnit,
  t: TFunction,
): string {
  if (best.bestWeightKg === null) {
    return formatDone(metric, best.bestValue, t)
  }

  const weight = formatLoad(best.bestWeightKg, unit)
  return `${formatMetricValue(metric, best.bestWeightValue)} × ${
    assisted ? t('workout.nextStep.help', { weight }) : weight
  }`
}

export type ShownSeries = {
  kind: ProgressSeries['kind']
  /** Weights as they are shown, so that the change is the difference of the two that are read. */
  points: ProgressSeries['points']
  format: (value: number) => string
  /** Whether any two points read differently. */
  changed: boolean
  /** From the first to the latest, with its sign. Null when they read the same. */
  change: string | null
}

/** The line of an exercise, ready to be drawn and written. */
export function shownSeries(
  exercise: ExerciseProgress,
  unit: WeightUnit,
  t: TFunction,
): ShownSeries {
  const { kind, points: stored } = progressSeries(exercise)
  const points =
    kind === 'value'
      ? stored
      : stored.map((point) => ({ ...point, value: shownWeight(point.value, unit) }))
  const format = (value: number) =>
    kind === 'value'
      ? formatDone(exercise.metric, value, t)
      : `${formatNumber(value, { maximumFractionDigits: 1 })} ${unit}`
  const first = points[0]?.value ?? 0
  const latest = points.at(-1)?.value ?? 0

  return {
    kind,
    points,
    format,
    // What reads the same did not change, such as a hold the clock logs as planned every time.
    changed: new Set(points.map(({ value }) => format(value))).size > 1,
    change:
      format(first) === format(latest)
        ? null
        : `${latest > first ? '+' : '−'}${format(Math.abs(latest - first))}`,
  }
}

/** Sets in a row with the same amount and load, as one: "4 × 6 × 65 kg". */
export function equalSets<T extends { value: number | null; weightKg: number | null }>(
  sets: readonly T[],
): { set: T; count: number }[] {
  const groups: { set: T; count: number }[] = []
  for (const set of sets) {
    const last = groups.at(-1)
    if (last && last.set.value === set.value && last.set.weightKg === set.weightKg) {
      last.count += 1
    } else {
      groups.push({ set, count: 1 })
    }
  }
  return groups
}
