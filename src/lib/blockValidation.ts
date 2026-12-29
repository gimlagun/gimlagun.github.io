import type { Block, Format, FormatKind } from './blockModel'
import { isMetric } from './metrics'
import { isExerciseRef, isRecord } from './validators'

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isAtLeast = (value: unknown, min: number): boolean => isNumber(value) && value >= min

const isPositive = (value: unknown): boolean => isNumber(value) && value > 0

const isNullOr = (value: unknown, check: (value: unknown) => boolean): boolean =>
  value === null || check(value)

function isAmount(value: unknown): boolean {
  if (value === null) {
    return true
  }

  if (isNumber(value)) {
    return value >= 0
  }

  return (
    isRecord(value) &&
    isAtLeast(value.min, 0) &&
    (value.max === null || (isNumber(value.max) && value.max >= (value.min as number)))
  )
}

function isTarget(value: unknown): boolean {
  return (
    isRecord(value) &&
    isMetric(value.metric) &&
    isAmount(value.value) &&
    isNullOr(value.weightKg, (weight) => isAtLeast(weight, 0)) &&
    isNullOr(value.rpe, (rpe) => isAtLeast(rpe, 1) && (rpe as number) <= 10)
  )
}

function isWarmupSet(value: unknown): boolean {
  return (
    isRecord(value) &&
    isAtLeast(value.value, 0) &&
    isNullOr(value.weightKg, (weight) => isAtLeast(weight, 0))
  )
}

const sideKinds = ['together', 'inTurn', 'alternating']

function isExercise(value: unknown, rounds: number | null): boolean {
  if (!isRecord(value)) {
    return false
  }

  const targets = value.targets
  return (
    typeof value.id === 'string' &&
    isExerciseRef(value.ref) &&
    typeof value.sides === 'string' &&
    sideKinds.includes(value.sides) &&
    typeof value.note === 'string' &&
    Array.isArray(value.warmup) &&
    value.warmup.every(isWarmupSet) &&
    Array.isArray(targets) &&
    targets.length > 0 &&
    targets.every(isTarget) &&
    (rounds === null ? targets.length === 1 : targets.length === 1 || targets.length === rounds) &&
    isNullOr(value.workSeconds, isPositive)
  )
}

type FormatOf<K extends FormatKind> = Extract<Format, { kind: K }>
type FormatChecker = { [K in FormatKind]: (format: Record<keyof FormatOf<K>, unknown>) => boolean }

/** One checker per format kind: a new kind fails the type check here. */
const formatCheckers: FormatChecker = {
  untilDone: (f) =>
    isAtLeast(f.rounds, 1) &&
    isAtLeast(f.restBetweenExercises, 0) &&
    isAtLeast(f.restBetweenRounds, 0),
  timed: (f) =>
    isAtLeast(f.rounds, 1) &&
    isPositive(f.workSeconds) &&
    isAtLeast(f.restSeconds, 0) &&
    isNullOr(f.restBetweenRounds, (rest) => isAtLeast(rest, 0)),
  every: (f) =>
    isAtLeast(f.rounds, 1) &&
    isPositive(f.seconds) &&
    (f.per === 'round' || f.per === 'exercise') &&
    isAtLeast(f.restBetweenRounds, 0),
  amrap: (f) => isPositive(f.seconds),
  forTime: (f) => isAtLeast(f.rounds, 1) && isNullOr(f.capSeconds, isPositive),
}

function isFormatKind(value: unknown): value is FormatKind {
  return typeof value === 'string' && Object.hasOwn(formatCheckers, value)
}

/** The rounds of a valid format, or undefined when it is not one; null for an amrap. */
function formatRoundsOf(format: unknown): number | null | undefined {
  if (!isRecord(format) || !isFormatKind(format.kind)) {
    return undefined
  }

  const check = formatCheckers[format.kind] as (format: Record<string, unknown>) => boolean
  if (!check(format)) {
    return undefined
  }

  return format.kind === 'amrap' ? null : (format.rounds as number)
}

export function isBlock(value: unknown): value is Block {
  if (!isRecord(value) || typeof value.id !== 'string') {
    return false
  }

  const rounds = formatRoundsOf(value.format)
  if (rounds === undefined) {
    return false
  }

  const { exercises, repeat } = value
  return (
    Array.isArray(exercises) &&
    exercises.length > 0 &&
    exercises.every((exercise) => isExercise(exercise, rounds)) &&
    new Set(exercises.map((exercise: { id: string }) => exercise.id)).size === exercises.length &&
    isRecord(repeat) &&
    isAtLeast(repeat.times, 1) &&
    isAtLeast(repeat.restSeconds, 0) &&
    isNullOr(value.readySeconds, (seconds) => isAtLeast(seconds, 0))
  )
}
