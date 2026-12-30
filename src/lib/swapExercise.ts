import { exerciseCatalogById, type CatalogExercise } from '@/data/exercises'
import { roundSeconds, stationChangeSeconds, windowSeconds } from '@/data/defaultRoutines/build'
import type { Amount, Block, Exercise, Target } from './blockModel'
import {
  amountTop,
  exerciseCount,
  normalizeTargets,
  targetForRound,
  workSecondsOf,
} from './blockHelpers'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE } from './limits'
import { catalogExercise, exerciseTakesWarmup, resolveSides } from './exerciseRef'
import { catalogExerciseRef } from './routines'

/** One exercise replaced by another, by position: compiled blocks get new ids every time. */
export type ExerciseSwap = {
  blockIndex: number
  /** Index in `block.exercises`. */
  exerciseIndex: number
  /** Catalog id of the new exercise. */
  exerciseId: string
}

/** Windows are rounded to this many seconds, and move in steps of it. */
const WINDOW_STEP_SECONDS = 15

/**
 * A window after the work in it changed by `workAfter - workBefore`: it moves in whole steps and
 * stays round, and never ends below the new work. The same change back gives the same window.
 */
function shiftedWindowSeconds(window: number, workBefore: number, workAfter: number): number {
  const change = workAfter - workBefore
  const step =
    Math.sign(change) * Math.round(Math.abs(change) / WINDOW_STEP_SECONDS) * WINDOW_STEP_SECONDS
  return Math.max(windowSeconds(workAfter), window + step)
}

/** Seconds of work in one round of an `every` window, the time to change exercises included. */
function windowWork(block: Block): number {
  return roundSeconds(block.exercises, 0)
}

/** Whether the block is a window per round that holds the work and the rest of a set or round. */
function hasRoundWindow(block: Block): block is Block & { format: { kind: 'every' } } {
  return block.format.kind === 'every' && block.format.per === 'round'
}

/** The block after its work changed: a window per round follows it, keeping its spare time. */
function followingWork(before: Block, after: Block): Block {
  if (!hasRoundWindow(before) || after.format.kind !== 'every') {
    return after
  }

  return {
    ...after,
    format: {
      ...after.format,
      seconds: shiftedWindowSeconds(before.format.seconds, windowWork(before), windowWork(after)),
    },
  }
}

/** Work that lasts what the clock says, whatever the exercise: a hold is one because it is held. */
export function isTimedEffort(block: Block, exercise: Exercise): boolean {
  const { metric, value } = targetForRound(exercise, 0)
  const entry = catalogExercise(exercise.ref)
  const hold = entry?.metric === 'time' && entry.pattern !== 'cardio'
  return block.format.kind === 'timed' && metric === 'time' && value === null && !hold
}

/**
 * The same work with another exercise. The old weight and note say nothing about the new one,
 * and the amounts stay when the metric is the same: all the targets change, or none.
 */
function swappedExercise(block: Block, current: Exercise, entry: CatalogExercise): Exercise {
  const ref = catalogExerciseRef(entry.id)
  const effort = isTimedEffort(block, current)
  const sameMetric = effort || targetForRound(current, 0).metric === entry.metric
  // A hold on the clock has no amount: its window is the work.
  const value = (target: Target): Amount =>
    sameMetric
      ? target.value
      : block.format.kind === 'timed' && entry.metric === 'time'
        ? null
        : entry.defaultValue

  return {
    ...current,
    ref,
    sides: resolveSides({ ref, sides: 'together' }),
    note: '',
    // Ramp-up weights belong to the old lift.
    warmup: exerciseTakesWarmup(ref)
      ? current.warmup.map((set) => ({ ...set, weightKg: null }))
      : [],
    targets: current.targets.map((target) => ({
      ...target,
      metric: effort ? target.metric : entry.metric,
      value: value(target),
      weightKg: null,
    })),
  }
}

function swapInBlock(block: Block, exerciseIndex: number, entry: CatalogExercise): Block {
  const exercises = block.exercises.map((exercise, index) =>
    index === exerciseIndex ? swappedExercise(block, exercise, entry) : exercise,
  )
  const { format } = block
  const next: Block = {
    ...block,
    exercises,
    // Holds in turn are called out by the clock, which needs the time to change stations.
    format:
      format.kind === 'timed' && format.restSeconds === 0 && exercises.length > 1
        ? { ...format, restSeconds: stationChangeSeconds(exercises) }
        : format,
  }

  if (!hasRoundWindow(block) || next.format.kind !== 'every') {
    return next
  }

  // The window holds work and rest: keep the rest, make room for the new work.
  const spare = Math.max(0, block.format.seconds - windowWork(block))
  return { ...next, format: { ...next.format, seconds: windowSeconds(windowWork(next) + spare) } }
}

/** Blocks with one exercise replaced. A swap that points nowhere changes nothing. */
export function swapExercise(blocks: Block[], swap: ExerciseSwap): Block[] {
  const entry = exerciseCatalogById.get(swap.exerciseId)
  const target = blocks[swap.blockIndex]
  if (!entry || !target?.exercises[swap.exerciseIndex]) {
    return blocks
  }

  return blocks.map((block, index) =>
    index === swap.blockIndex ? swapInBlock(block, swap.exerciseIndex, entry) : block,
  )
}

/** The sets of a block: its repeats when it has them, else its rounds. */
export type SetsEdit = { blockIndex: number; sets: number }

/** The target value of one exercise, in its current metric. */
export type ValueEdit = { blockIndex: number; exerciseIndex: number; value: number }

export type RemoveEdit = { blockIndex: number; exerciseIndex: number; remove: true }

/** A change to a block of a preview, told apart by its fields. Indexes are at the time it applies. */
export type BlockEdit = ExerciseSwap | SetsEdit | ValueEdit | RemoveEdit

function clampInteger(value: number, max: number): number {
  return Math.min(max, Math.max(1, Math.round(value)))
}

/** The sets a stepper shows: repeats when there are some, else the rounds; null when open. */
export function blockSets(block: Block): number | null {
  if (block.repeat.times > 1) {
    return block.repeat.times
  }

  return block.format.kind === 'amrap' ? null : block.format.rounds
}

function withSets(block: Block, amount: number): Block {
  const sets = clampInteger(amount, MAX_SETS)
  if (sets === blockSets(block)) {
    return block
  }

  if (block.repeat.times > 1) {
    return { ...block, repeat: { ...block.repeat, times: sets } }
  }

  const { format } = block
  if (format.kind === 'amrap') {
    return block
  }

  // A new round does what the last one did, and a round taken away takes its target.
  return {
    ...block,
    format: { ...format, rounds: sets },
    exercises: block.exercises.map((exercise) =>
      normalizeTargets(
        {
          ...exercise,
          targets:
            exercise.targets.length === 1
              ? exercise.targets
              : Array.from({ length: sets }, (_, round) => targetForRound(exercise, round)),
        },
        sets,
      ),
    ),
  }
}

function movedAmount(value: Amount, change: number, max: number): Amount {
  if (value === null) {
    return null
  }

  if (typeof value === 'number') {
    return clampInteger(value + change, max)
  }

  return {
    min: clampInteger(value.min + change, max),
    max: value.max === null ? null : clampInteger(value.max + change, max),
  }
}

function withTarget(block: Block, exerciseIndex: number, amount: number): Block {
  const exercise = block.exercises[exerciseIndex]
  if (!exercise) {
    return block
  }

  const { format } = block
  const first = targetForRound(exercise, 0)
  const replaceExercise = (changed: Exercise, nextFormat = format): Block => ({
    ...block,
    format: nextFormat,
    exercises: block.exercises.map((item, index) => (index === exerciseIndex ? changed : item)),
  })

  if (format.kind === 'timed' && first.metric === 'time' && first.value === null) {
    // A hold on the clock is as long as its work time, for each side.
    const seconds = clampInteger(amount, MAX_SECONDS)
    if (seconds === workSecondsOf(format, exercise)) {
      return block
    }

    return block.exercises.length === 1
      ? replaceExercise({ ...exercise, workSeconds: null }, { ...format, workSeconds: seconds })
      : replaceExercise({
          ...exercise,
          workSeconds: seconds === format.workSeconds ? null : seconds,
        })
  }

  const top = amountTop(first.value)
  const max = first.metric === 'time' ? MAX_SECONDS : MAX_TARGET_VALUE
  // Every target moves by the same step; an open amount takes the new one.
  const change = top === null ? 0 : clampInteger(amount, max) - top
  const targets = exercise.targets.map((target) => ({
    ...target,
    value: top === null ? clampInteger(amount, max) : movedAmount(target.value, change, max),
  }))
  if (JSON.stringify(targets) === JSON.stringify(exercise.targets)) {
    return block
  }

  return followingWork(block, replaceExercise({ ...exercise, targets }))
}

/** Blocks without one exercise; a block left empty goes too. The last exercise stays. */
function withoutExercise(blocks: Block[], edit: RemoveEdit): Block[] {
  const block = blocks[edit.blockIndex]
  if (!block || exerciseCount(blocks) <= 1) {
    return blocks
  }

  const exercises = block.exercises.filter((_, index) => index !== edit.exerciseIndex)
  if (exercises.length === 0) {
    return blocks.filter((_, index) => index !== edit.blockIndex)
  }

  const next = followingWork(block, { ...block, exercises })
  return blocks.map((entry, index) => (index === edit.blockIndex ? next : entry))
}

/**
 * Blocks with one edit applied. An edit that points nowhere, or changes nothing, returns the same
 * blocks. Amounts are clamped to the limits of a routine, at least 1.
 */
export function editBlocks(blocks: Block[], edit: BlockEdit): Block[] {
  if ('exerciseId' in edit) {
    return swapExercise(blocks, edit)
  }

  const target = blocks[edit.blockIndex]
  if (!target) {
    return blocks
  }

  const replace = (next: Block) =>
    next === target
      ? blocks
      : blocks.map((block, index) => (index === edit.blockIndex ? next : block))

  if ('sets' in edit) {
    return replace(withSets(target, edit.sets))
  }

  if (!target.exercises[edit.exerciseIndex]) {
    return blocks
  }

  return 'remove' in edit
    ? withoutExercise(blocks, edit)
    : replace(withTarget(target, edit.exerciseIndex, edit.value))
}
