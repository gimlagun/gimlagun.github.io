import type { Amount, Exercise, Target } from './blockModel'
import { amountTop, bodySides } from './blockHelpers'
import { defaultSecondsPerMeter } from './blocks'
import { catalogExercise } from './exerciseRef'
import type { Metric } from './routines'

/** A rep or a calorie takes about four seconds: deliberately conservative. */
const SECONDS_PER_UNIT = 4

/** What an open amount counts when the catalog has no default in the same metric. */
const FALLBACK_AMOUNT: Record<Metric, number> = { reps: 10, time: 30, distance: 100, calories: 10 }

/** The amount an estimate assumes: the top of a range, or a default when it is open. */
function assumedAmount(exercise: Pick<Exercise, 'ref'>, metric: Metric, value: Amount): number {
  const top = amountTop(value)
  if (top !== null) {
    return top
  }

  const catalog = catalogExercise(exercise.ref)
  return catalog && catalog.metric === metric ? catalog.defaultValue : FALLBACK_AMOUNT[metric]
}

/** Seconds of work for an amount of a metric, one side. */
export function metricSeconds(
  exercise: Pick<Exercise, 'ref'>,
  metric: Metric,
  value: Amount,
): number {
  const amount = assumedAmount(exercise, metric, value)
  switch (metric) {
    case 'time':
      return amount
    case 'distance':
      return amount * (catalogExercise(exercise.ref)?.paceSecondsPerMeter ?? defaultSecondsPerMeter)
    default:
      return amount * SECONDS_PER_UNIT
  }
}

/** Seconds of one set of an exercise, both sides included. */
export function amountSeconds(
  exercise: Pick<Exercise, 'ref' | 'sides'>,
  target: Pick<Target, 'metric' | 'value'>,
): number {
  return metricSeconds(exercise, target.metric, target.value) * bodySides(exercise)
}
