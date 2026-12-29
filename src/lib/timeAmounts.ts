import type { Amount, Exercise, Target } from './blockModel'
import { amountTop, bodySides, targetForRound } from './blockHelpers'
import { catalogExercise } from './exerciseRef'
import type { Metric } from './routines'

/** A rep or a calorie takes about four seconds: deliberately conservative. */
const SECONDS_PER_UNIT = 4

/** Pace for distance work without a catalog pace: a 6:00 min/km run. */
export const defaultSecondsPerMeter = 0.36

/** Seconds of work a performed or prescribed amount asks for, assuming a pace when not timed. */
export function targetSeconds(
  target: { metric: Metric; value: number },
  secondsPerMeter = defaultSecondsPerMeter,
): number {
  switch (target.metric) {
    case 'time':
      return target.value
    case 'distance':
      return target.value * secondsPerMeter
    default:
      return target.value * SECONDS_PER_UNIT
  }
}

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
  return targetSeconds(
    { metric, value: assumedAmount(exercise, metric, value) },
    catalogExercise(exercise.ref)?.paceSecondsPerMeter ?? defaultSecondsPerMeter,
  )
}

/** Seconds of one set of an exercise, both sides included. */
export function amountSeconds(
  exercise: Pick<Exercise, 'ref' | 'sides'>,
  target: Pick<Target, 'metric' | 'value'>,
): number {
  return metricSeconds(exercise, target.metric, target.value) * bodySides(exercise)
}

/** Seconds of one set of an exercise at a round (the first by default), both sides included. */
export function exerciseSeconds(exercise: Exercise, round = 0): number {
  return amountSeconds(exercise, targetForRound(exercise, round))
}
