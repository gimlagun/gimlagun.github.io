import type { Amount, Block, Exercise, Format, FormatKind, Target } from './blockModel'
import { createId, customExerciseRef, type Side } from './routines'

/** Seconds to change sides on the clock, when the sides go in turn. */
export const SIDE_CHANGE_SECONDS = 5

/** Below this rest between rounds, one exercise repeated is a single set. */
const CLUSTER_REST_SECONDS = 30

export function createTarget(overrides: Partial<Target> = {}): Target {
  return { metric: 'reps', value: 10, weightKg: null, rpe: null, ...overrides }
}

export function createExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: createId(),
    ref: customExerciseRef(),
    sides: 'together',
    note: '',
    warmup: [],
    targets: [createTarget()],
    workSeconds: null,
    ...overrides,
  }
}

/** Every kind of format, in the order an editor offers them. */
export const formatKinds: readonly FormatKind[] = [
  'untilDone',
  'timed',
  'every',
  'amrap',
  'forTime',
]

/** A format of this kind with the values a new block starts from. */
export function createFormat(kind: FormatKind): Format {
  switch (kind) {
    case 'untilDone':
      return { kind, rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 }
    case 'timed':
      return { kind, rounds: 8, workSeconds: 20, restSeconds: 10, restBetweenRounds: null }
    case 'every':
      return { kind, rounds: 10, seconds: 60, per: 'round', restBetweenRounds: 0 }
    case 'amrap':
      return { kind, seconds: 720 }
    case 'forTime':
      return { kind, rounds: 1, capSeconds: null }
  }
}

export function createBlock(format: Format, overrides: Partial<Block> = {}): Block {
  return {
    id: createId(),
    exercises: [createExercise()],
    format,
    repeat: { times: 1, restSeconds: 0 },
    readySeconds: null,
    ...overrides,
  }
}

/** Whether a block is the sets of one exercise, with or without a clock: they are called sets. */
export function isSetsBlock(block: Block): boolean {
  const { kind } = block.format
  return block.exercises.length === 1 && kind !== 'amrap' && kind !== 'forTime'
}

/** Rounds of a format, or null for an amrap, whose rounds are open. */
export function formatRounds(format: Format): number | null {
  return format.kind === 'amrap' ? null : format.rounds
}

/** Seconds of one round of a `timed` block, without the rest after it. */
export function timedRoundSeconds(block: Block): number {
  const { format, exercises } = block
  if (format.kind !== 'timed') {
    return 0
  }

  const work = exercises.reduce((sum, exercise) => {
    const sides = exerciseSides(exercise)
    return sum + workSecondsOf(format, exercise) * sides + (sides - 1) * SIDE_CHANGE_SECONDS
  }, 0)
  return work + Math.max(0, exercises.length - 1) * format.restSeconds
}

/** The target of a round (0-based): its own, or the last one when there is a single target. */
export function targetForRound(exercise: Exercise, round: number): Target {
  const targets = exercise.targets
  return targets[round] ?? targets[targets.length - 1] ?? createTarget()
}

/** Entries an exercise logs per round: two when the sides go in turn. */
export function exerciseSides(exercise: Pick<Exercise, 'sides'>): number {
  return exercise.sides === 'inTurn' ? 2 : 1
}

/** How many times the target is done in a set, for volume and time: two unless together. */
export function bodySides(exercise: Pick<Exercise, 'sides'>): number {
  return exercise.sides === 'together' ? 1 : 2
}

/** Entries of an exercise in the whole block, repeats included; none in an amrap. */
export function entryCount(block: Block, exercise: Exercise): number {
  const rounds = formatRounds(block.format)
  return rounds === null ? 0 : block.repeat.times * rounds * exerciseSides(exercise)
}

export type EntryPosition = { repeat: number; round: number; side: Side | null }

/** Where the entry at `index` of an exercise falls: ordered by repeat, then round, then side. */
export function entryPosition(block: Block, exercise: Exercise, index: number): EntryPosition {
  const rounds = formatRounds(block.format)
  if (rounds === null) {
    return { repeat: 0, round: index, side: null }
  }

  const sides = exerciseSides(exercise)
  const perRepeat = rounds * sides
  const inRepeat = index % perRepeat
  return {
    repeat: Math.floor(index / perRepeat),
    round: Math.floor(inRepeat / sides),
    side: sides === 2 ? (inRepeat % 2 === 0 ? 'left' : 'right') : null,
  }
}

/** The inverse of `entryPosition`. */
export function entryIndex(block: Block, exercise: Exercise, position: EntryPosition): number {
  const rounds = formatRounds(block.format)
  if (rounds === null) {
    return position.round
  }

  const sides = exerciseSides(exercise)
  return (
    position.repeat * rounds * sides + position.round * sides + (position.side === 'right' ? 1 : 0)
  )
}

/** The most an amount asks for: a number, the top of a range, or its minimum when it is open. */
export function amountTop(value: Amount): number | null {
  if (value === null || typeof value === 'number') {
    return value
  }

  return value.max ?? value.min
}

/** The least an amount asks for: a number, or the bottom of a range. */
export function amountBottom(value: Amount): number | null {
  if (value === null || typeof value === 'number') {
    return value
  }

  return value.min
}

/** Work seconds of an exercise in a timed format: its own, or the format's. */
export function workSecondsOf(
  format: Extract<Format, { kind: 'timed' }>,
  exercise: Pick<Exercise, 'workSeconds'>,
): number {
  return exercise.workSeconds ?? format.workSeconds
}

/** Rest after the last exercise of a round. */
export function restAfterRound(format: Format): number {
  switch (format.kind) {
    case 'timed':
      return format.restBetweenRounds ?? format.restSeconds
    case 'untilDone':
    case 'every':
      return format.restBetweenRounds
    default:
      return 0
  }
}

/**
 * Sets an exercise counts for totals and weekly volume: the rounds of every repeat. When one
 * exercise is repeated with under 30 s of rest between rounds (`untilDone` or `timed`), the
 * repeat is a single set. An amrap counts none. Sides are not multiplied here: use `bodySides`.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- same for every exercise of a block today
export function countedSets(block: Block, _exercise: Exercise): number {
  const { format } = block
  if (format.kind === 'amrap') {
    return 0
  }

  const clustered =
    (format.kind === 'untilDone' || format.kind === 'timed') &&
    block.exercises.length === 1 &&
    format.rounds > 1 &&
    restAfterRound(format) < CLUSTER_REST_SECONDS

  return (clustered ? 1 : format.rounds) * block.repeat.times
}

function sameTarget(a: Target, b: Target): boolean {
  return (
    a.metric === b.metric &&
    a.weightKg === b.weightKg &&
    a.rpe === b.rpe &&
    JSON.stringify(a.value) === JSON.stringify(b.value)
  )
}

/** Keeps one target or exactly `rounds`: cuts extra ones, repeats the last, collapses equal ones. */
export function normalizeTargets(exercise: Exercise, rounds: number): Exercise {
  const first = exercise.targets[0]
  if (!first || exercise.targets.length === 1 || rounds <= 1) {
    return exercise.targets.length === 1 ? exercise : { ...exercise, targets: first ? [first] : [] }
  }

  const targets = Array.from({ length: rounds }, (_, round) => targetForRound(exercise, round))
  const equal = targets.every((target) => sameTarget(target, targets[0] ?? first))
  return { ...exercise, targets: equal ? [first] : targets }
}

/** Entries of every exercise of the block: the sets to log, both sides and repeats included. */
export function blockTotalEntries(block: Block): number {
  return block.exercises.reduce((sum, exercise) => sum + entryCount(block, exercise), 0)
}

/** Entries of all the blocks. A session's total is that of its prescription. */
export function totalEntries(blocks: readonly Block[]): number {
  return blocks.reduce((sum, block) => sum + blockTotalEntries(block), 0)
}

/** Times the block goes through its exercises: rounds of every repeat; none in an amrap. */
export function blockOccurrences(block: Block): number {
  return (formatRounds(block.format) ?? 0) * block.repeat.times
}

/** Entries one round of the block logs: one per exercise, two for each that goes in turn. */
export function blockSideUnits(block: Block): number {
  return block.exercises.reduce((sum, exercise) => sum + exerciseSides(exercise), 0)
}

/** Whether the block has no exercise to do: an editor still filling it in. */
export function blockIsEmpty(block: Pick<Block, 'exercises'>): boolean {
  return block.exercises.length === 0
}

/** Exercises of all the blocks, as many times as they are listed. */
export function exerciseCount(blocks: readonly Pick<Block, 'exercises'>[]): number {
  return blocks.reduce((sum, block) => sum + block.exercises.length, 0)
}

/** Exhaustiveness guard: a new union member turns the call site into a type error. */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`)
}
