import type { ExerciseRef, Metric, WarmupSet } from './routines'

/**
 * The block of a routine: exercises plus a format, which says who ends the work
 * (`docs/workout-model-v2.md`). It is being built beside the block kinds of `routines.ts`, which it
 * will replace.
 */

/**
 * How an exercise treats the two sides of the body. `together`: the target is the total. `inTurn`:
 * the target is for one side, left and then right, with an entry each. `alternating`: the target is
 * for one side, but they change at every repetition, so both are one set with one entry.
 */
export type Sides = 'together' | 'inTurn' | 'alternating'

/** `max: null` is "min or more". */
export type AmountRange = { min: number; max: number | null }

/** Reps, seconds, meters or kcal, by metric. Null is as many, or as long, as possible. */
export type Amount = number | AmountRange | null

export type Target = {
  metric: Metric
  value: Amount
  weightKg: number | null
  /** Prescribed effort, 1-10: "2 reps in reserve" is 8. */
  rpe: number | null
}

export type Exercise = {
  id: string
  ref: ExerciseRef
  sides: Sides
  /** How to do it here: tempo, pauses, hand width. Empty when there is nothing to add. */
  note: string
  /** Ramp-up sets shown before the work; they are never logged. */
  warmup: WarmupSet[]
  /** One target for every round, or exactly one per round. Never empty. */
  targets: Target[]
  /** Only in a `timed` format: its own work time. Null uses the format's. */
  workSeconds: number | null
}

/** The user ends the work with Done; the rest is timed. */
export type UntilDoneFormat = {
  kind: 'untilDone'
  rounds: number
  restBetweenExercises: number
  restBetweenRounds: number
}

/** The clock ends the work and the rest. */
export type TimedFormat = {
  kind: 'timed'
  rounds: number
  /** For each side when the sides go in turn. */
  workSeconds: number
  /** After each exercise. */
  restSeconds: number
  /** After the last exercise of a round; null uses `restSeconds`. */
  restBetweenRounds: number | null
}

/** Work starts every so often, and what is left of the window is the rest. */
export type EveryFormat = {
  kind: 'every'
  rounds: number
  /** Length of a window, which holds both sides. */
  seconds: number
  /** Whether a window holds a whole round or one exercise. */
  per: 'round' | 'exercise'
  /** On top of the windows, usually 0. */
  restBetweenRounds: number
}

/** As many rounds as possible until the clock ends. */
export type AmrapFormat = { kind: 'amrap'; seconds: number }

/** All the rounds against a stopwatch. */
export type ForTimeFormat = { kind: 'forTime'; rounds: number; capSeconds: number | null }

export type Format = UntilDoneFormat | TimedFormat | EveryFormat | AmrapFormat | ForTimeFormat

export type FormatKind = Format['kind']

/** The whole format again, with a rest in between. `times: 1` is once. */
export type Repeat = { times: number; restSeconds: number }

export type Block = {
  id: string
  /** Never empty in a saved routine. */
  exercises: Exercise[]
  format: Format
  repeat: Repeat
  /** Time to get into position; 0 is off and null uses the routine's. */
  readySeconds: number | null
}
