import { roundSeconds, windowSeconds } from '@/data/defaultRoutines/build'
import type { Amount, Block, Exercise, Format, Target } from './blockModel'
import { amountBottom, amountTop, restAfterRound, targetForRound } from './blockHelpers'
import { catalogExercise } from './exerciseRef'
import { exerciseSeconds } from './timeAmounts'
import type { Metric } from './routines'
import { swapExercise } from './swapExercise'

/**
 * The pure changes the block editor makes. Each keeps what the form does not show: ranges, effort,
 * notes, a target per round, repeats and the time to get into position all stay where they are.
 */

/** What a new amount starts from when nothing else says: the catalog's, else a round number. */
const FALLBACK_AMOUNT: Record<Metric, number> = { reps: 10, time: 30, distance: 100, calories: 10 }

/** The amount a number replaces an open one or a range with: the top of a range, else a default. */
export function numberFor(exercise: Pick<Exercise, 'ref'>, metric: Metric, value: Amount): number {
  const top = amountTop(value)
  if (top !== null) {
    return top
  }

  const catalog = catalogExercise(exercise.ref)
  return catalog && catalog.metric === metric ? catalog.defaultValue : FALLBACK_AMOUNT[metric]
}

/** Whether the exercise is a hold on a clock: its window is the work and it has no amount. */
export function isClockHold(format: Format, exercise: Exercise): boolean {
  const first = targetForRound(exercise, 0)
  return format.kind === 'timed' && first.metric === 'time' && first.value === null
}

/** Every target of the exercise changed the same way. */
export function mapTargets(exercise: Exercise, change: (target: Target) => Target): Exercise {
  return { ...exercise, targets: exercise.targets.map(change) }
}

/** The exercise with its amount made a number: of its first target when it has several. */
export function withNumber(exercise: Exercise): Exercise {
  const first = targetForRound(exercise, 0)
  return {
    ...exercise,
    targets: [{ ...first, value: numberFor(exercise, first.metric, first.value) }],
  }
}

/** How an amount is asked for: exactly, between two numbers, from a number up, or as many as can be. */
export type AmountKind = 'exact' | 'range' | 'atLeast' | 'open'

export function amountKind(value: Amount): AmountKind {
  if (value === null) {
    return 'open'
  }

  if (typeof value === 'number') {
    return 'exact'
  }

  return value.max === null ? 'atLeast' : 'range'
}

/**
 * The amount of another kind, starting from the one it replaces: a range gives its top as a number
 * and an open amount starts from the exercise's usual one. Never a range that ends below its start.
 */
export function withAmountKind(
  exercise: Pick<Exercise, 'ref'>,
  metric: Metric,
  value: Amount,
  kind: AmountKind,
): Amount {
  if (kind === 'open') {
    return null
  }

  if (amountKind(value) === kind) {
    return value
  }

  switch (kind) {
    case 'exact':
      return numberFor(exercise, metric, value)
    case 'atLeast': {
      const base = amountBottom(value)
      return { min: base ?? numberFor(exercise, metric, value), max: null }
    }
    case 'range': {
      const top = numberFor(exercise, metric, value)
      const bottom =
        typeof value === 'object' && value !== null
          ? value.min
          : metric === 'reps'
            ? Math.max(1, Math.round(top * 0.8))
            : top
      return { min: Math.min(bottom, top), max: top }
    }
  }
}

/** The exercise with the same target in every round: its first one. */
export function withSameTargets(exercise: Exercise): Exercise {
  return { ...exercise, targets: [targetForRound(exercise, 0)] }
}

/** The exercise measured in another way. A hold on a clock stays without an amount. */
export function withMetric(format: Format, exercise: Exercise, metric: Metric): Exercise {
  const hold = isClockHold(format, exercise)
  return mapTargets(exercise, (target) => ({
    ...target,
    metric,
    value: format.kind === 'timed' && metric === 'time' && hold ? null : target.value,
  }))
}

/** How a block of sets rests: after each set, or by starting a new set at a fixed time. */
export type RestMode = 'rest' | 'every'

/** The block with another way of resting, with a time that keeps the same pace. */
export function withRestMode(block: Block, mode: RestMode): Block {
  const { format } = block
  const [exercise] = block.exercises
  if (!exercise) {
    return block
  }

  if (mode === 'every' && format.kind === 'untilDone') {
    return {
      ...block,
      format: {
        kind: 'every',
        rounds: format.rounds,
        seconds: windowSeconds(exerciseSeconds(exercise) + format.restBetweenRounds),
        per: 'round',
        restBetweenRounds: 0,
      },
    }
  }

  if (mode === 'rest' && format.kind === 'every') {
    return {
      ...block,
      format: {
        kind: 'untilDone',
        rounds: format.rounds,
        restBetweenExercises: 0,
        restBetweenRounds:
          Math.max(0, Math.round(format.seconds - exerciseSeconds(exercise))) +
          format.restBetweenRounds,
      },
    }
  }

  return block
}

/** Rest after each round, as one number: the way a single exercise rests between sets. */
export function setsRest(format: Format): number {
  return restAfterRound(format)
}

/** The format with another rest after each round of a block of one exercise. */
export function withSetsRest(format: Format, seconds: number): Format {
  switch (format.kind) {
    case 'untilDone':
      return { ...format, restBetweenRounds: seconds }
    case 'timed':
      return {
        ...format,
        restSeconds: seconds,
        restBetweenRounds: format.restBetweenRounds === null ? null : seconds,
      }
    case 'every':
      return { ...format, restBetweenRounds: seconds }
    default:
      return format
  }
}

/** The exercises of a ladder with one target per amount, each keeping its weight and effort. */
export function withScheme(exercises: Exercise[], scheme: number[]): Exercise[] {
  return exercises.map((exercise) => ({
    ...exercise,
    targets: scheme.map((value, round) => ({ ...targetForRound(exercise, round), value })),
  }))
}

/** The amounts of a ladder as numbers, or null when a round has a range or is open. */
export function schemeOf(exercise: Exercise): number[] | null {
  const values = exercise.targets.map((target) => target.value)
  return values.every((value): value is number => typeof value === 'number') ? values : null
}

/** An interval measured by time, on the clock, or by distance, to be done and tapped. */
export type IntervalWork = 'time' | 'distance'

export function intervalWork(block: Block): IntervalWork {
  return block.format.kind === 'timed' ? 'time' : 'distance'
}

/** The interval worked by another measure: the clock for time, Done for a distance. */
export function withIntervalWork(block: Block, work: IntervalWork): Block {
  const { format } = block
  const [exercise] = block.exercises
  if (
    !exercise ||
    work === intervalWork(block) ||
    (format.kind !== 'timed' && format.kind !== 'untilDone')
  ) {
    return block
  }

  const first = targetForRound(exercise, 0)
  if (work === 'distance' && format.kind === 'timed') {
    return {
      ...block,
      format: {
        kind: 'untilDone',
        rounds: format.rounds,
        restBetweenExercises: 0,
        restBetweenRounds: restAfterRound(format),
      },
      exercises: [
        {
          ...exercise,
          workSeconds: null,
          targets: [{ ...first, metric: 'distance', value: FALLBACK_AMOUNT.distance * 4 }],
        },
      ],
    }
  }

  if (work === 'time' && format.kind === 'untilDone') {
    return {
      ...block,
      format: {
        kind: 'timed',
        rounds: format.rounds,
        workSeconds: 60,
        restSeconds: format.restBetweenRounds,
        restBetweenRounds: null,
      },
      exercises: [{ ...exercise, targets: [{ ...first, metric: 'time', value: null }] }],
    }
  }

  return block
}

/** Rounds at the user's pace, each given a window of the clock that fits its work and its rest. */
export function withRoundClock(block: Block): Block {
  const { format } = block
  if (format.kind !== 'untilDone') {
    return block
  }

  return {
    ...block,
    format: {
      kind: 'every',
      rounds: format.rounds,
      seconds: windowSeconds(
        roundSeconds(block.exercises, format.restBetweenExercises) + format.restBetweenRounds,
      ),
      per: 'round',
      restBetweenRounds: 0,
    },
  }
}

/** Rounds that start on the clock changed to rounds the user finishes and rests after. */
export function withOwnPace(block: Block): Block {
  const { format } = block
  if (format.kind !== 'every') {
    return block
  }

  const work = roundSeconds(block.exercises, 0)
  return {
    ...block,
    format: {
      kind: 'untilDone',
      rounds: format.rounds,
      restBetweenExercises: 0,
      restBetweenRounds: Math.max(0, Math.round(format.seconds - work)) + format.restBetweenRounds,
    },
  }
}

/** The block with one exercise swapped for a catalog one, through the swap rules. */
export function swapBlockExercise(block: Block, exerciseIndex: number, exerciseId: string): Block {
  const [next] = swapExercise([block], { blockIndex: 0, exerciseIndex, exerciseId })
  return next ?? block
}

/** Whether the block repeats or gives each exercise its own window, so its options show open. */
export function blockOptionsInUse(block: Block): boolean {
  return (
    block.repeat.times > 1 || (block.format.kind === 'every' && block.format.per === 'exercise')
  )
}
