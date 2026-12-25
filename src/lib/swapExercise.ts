import { exerciseCatalogById, type CatalogExercise } from '@/data/exercises'
import { blockOnTheClock, shiftedWindowSeconds, stationChangeSeconds } from './blockClock'
import {
  blockEstimatedSeconds,
  blockExercises,
  exerciseSeconds,
  routineExerciseCount,
} from './blocks'
import { MAX_SECONDS, MAX_SETS, MAX_TARGET_VALUE } from './limits'
import { exerciseTakesWarmup } from './exerciseRef'
import { catalogExerciseRef, type CircuitBlock, type Exercise, type RoutineBlock } from './routines'

/** One exercise replaced by another, by position: compiled blocks get new ids every time. */
export type ExerciseSwap = {
  blockIndex: number
  /** Index in `blockExercises(block)`; 0 for a sets block. */
  exerciseIndex: number
  /** Catalog id of the new exercise. */
  exerciseId: string
}

/** The same work with another exercise. The old weight says nothing about the new one. */
function swappedExercise(current: Exercise, entry: CatalogExercise): Exercise {
  const ref = catalogExerciseRef(entry.id)
  const sameMetric = current.target.metric === entry.metric

  return {
    ...current,
    ref,
    target: {
      metric: entry.metric,
      value: sameMetric ? current.target.value : entry.defaultValue,
      weightKg: null,
    },
    perSide: entry.perSide ?? false,
  }
}

function swapInBlock(block: RoutineBlock, exerciseIndex: number, entry: CatalogExercise) {
  if (block.kind === 'interval') {
    return block
  }

  if (block.kind === 'sets') {
    const next = {
      ...block,
      exercise: swappedExercise(block.exercise, entry),
      // Ramp-up weights belong to the old lift.
      warmup: exerciseTakesWarmup(catalogExerciseRef(entry.id))
        ? block.warmup.map((set) => ({ ...set, weightKg: null }))
        : [],
    }
    if (block.setDurationSeconds === null) {
      return next
    }

    // The window holds work and rest: keep the rest, make room for the new work.
    const spare = Math.max(0, block.setDurationSeconds - exerciseSeconds(block.exercise))
    return blockOnTheClock({
      ...next,
      setDurationSeconds: null,
      restSeconds: block.restSeconds + spare,
    })
  }

  const exercises = block.exercises.map((exercise, index) =>
    index === exerciseIndex ? swappedExercise(exercise, entry) : exercise,
  )
  if (block.kind !== 'circuit') {
    return { ...block, exercises }
  }

  const next = {
    ...block,
    exercises,
    restBetweenExercisesSeconds:
      block.restBetweenExercisesSeconds || stationChangeSeconds(exercises),
  }
  if (block.roundDurationSeconds === null) {
    return next
  }

  const work = blockEstimatedSeconds({
    ...block,
    rounds: 1,
    roundDurationSeconds: null,
    restBetweenRoundsSeconds: 0,
  })
  return blockOnTheClock({
    ...next,
    roundDurationSeconds: null,
    restBetweenRoundsSeconds:
      block.restBetweenRoundsSeconds + Math.max(0, block.roundDurationSeconds - work),
  })
}

/** Blocks with one exercise replaced. A swap that points nowhere changes nothing. */
export function swapExercise(blocks: RoutineBlock[], swap: ExerciseSwap): RoutineBlock[] {
  const entry = exerciseCatalogById.get(swap.exerciseId)
  const target = blocks[swap.blockIndex]
  if (!entry || !target || !blockExercises(target)[swap.exerciseIndex]) {
    return blocks
  }

  return blocks.map((block, index) =>
    index === swap.blockIndex ? swapInBlock(block, swap.exerciseIndex, entry) : block,
  )
}

/** The sets of a sets block, or the rounds of a circuit, EMOM or for-time block. */
export type SetsEdit = { blockIndex: number; sets: number }

/** The target value of one exercise, in its current metric. */
export type ValueEdit = { blockIndex: number; exerciseIndex: number; value: number }

export type RemoveEdit = { blockIndex: number; exerciseIndex: number; remove: true }

/** A change to a block of a preview, told apart by its fields. Indexes are at the time it applies. */
export type BlockEdit = ExerciseSwap | SetsEdit | ValueEdit | RemoveEdit

function clampInteger(value: number, max: number): number {
  return Math.min(max, Math.max(1, Math.round(value)))
}

function circuitWorkSeconds(block: CircuitBlock): number {
  return blockEstimatedSeconds({
    ...block,
    rounds: 1,
    roundDurationSeconds: null,
    restBetweenRoundsSeconds: 0,
  })
}

/** A circuit after its work changed: its round window follows, rounds never touch it. */
function circuitFollowingWork(before: CircuitBlock, after: CircuitBlock): CircuitBlock {
  if (before.roundDurationSeconds === null) {
    return after
  }

  return {
    ...after,
    roundDurationSeconds: shiftedWindowSeconds(
      before.roundDurationSeconds,
      circuitWorkSeconds(before),
      circuitWorkSeconds(after),
    ),
  }
}

function withAmount(block: RoutineBlock, amount: number): RoutineBlock {
  switch (block.kind) {
    case 'sets': {
      const sets = clampInteger(amount, MAX_SETS)
      return sets === block.sets ? block : { ...block, sets }
    }
    case 'circuit':
    case 'emom':
    case 'forTime': {
      const rounds = clampInteger(amount, MAX_SETS)
      return rounds === block.rounds ? block : { ...block, rounds }
    }
    default:
      return block
  }
}

function withTarget(block: RoutineBlock, exerciseIndex: number, amount: number): RoutineBlock {
  if (block.kind === 'interval' || block.kind === 'ladder') {
    return block
  }

  const changed = (exercise: Exercise): Exercise => ({
    ...exercise,
    target: {
      ...exercise.target,
      value: clampInteger(
        amount,
        exercise.target.metric === 'time' ? MAX_SECONDS : MAX_TARGET_VALUE,
      ),
    },
  })

  if (block.kind === 'sets') {
    const exercise = changed(block.exercise)
    if (exercise.target.value === block.exercise.target.value) {
      return block
    }

    const next = { ...block, exercise }
    if (block.setDurationSeconds === null) {
      return next
    }

    // A hold's window is its work; other windows keep their spare time.
    return exercise.target.metric === 'time'
      ? blockOnTheClock({ ...next, setDurationSeconds: null })
      : {
          ...next,
          setDurationSeconds: shiftedWindowSeconds(
            block.setDurationSeconds,
            exerciseSeconds(block.exercise),
            exerciseSeconds(exercise),
          ),
        }
  }

  const exercises = block.exercises.map((exercise, index) =>
    index === exerciseIndex ? changed(exercise) : exercise,
  )
  if (exercises.every((exercise, index) => exercise === block.exercises[index])) {
    return block
  }

  const next = { ...block, exercises }
  return block.kind === 'circuit' ? circuitFollowingWork(block, { ...block, exercises }) : next
}

/** Blocks without one exercise; a block left empty goes too. The last exercise stays. */
function withoutExercise(blocks: RoutineBlock[], edit: RemoveEdit): RoutineBlock[] {
  const block = blocks[edit.blockIndex]
  if (!block || routineExerciseCount({ blocks }) <= 1) {
    return blocks
  }

  const dropBlock = () => blocks.filter((_, index) => index !== edit.blockIndex)
  if (block.kind === 'sets') {
    return dropBlock()
  }
  if (block.kind === 'interval') {
    return blocks
  }

  const exercises = block.exercises.filter((_, index) => index !== edit.exerciseIndex)
  if (exercises.length === 0) {
    return dropBlock()
  }

  const next =
    block.kind === 'circuit'
      ? circuitFollowingWork(block, { ...block, exercises })
      : { ...block, exercises }
  return blocks.map((entry, index) => (index === edit.blockIndex ? next : entry))
}

/**
 * Blocks with one edit applied. An edit that points nowhere, or changes nothing, returns the same
 * blocks. Amounts are clamped to the limits of a routine, at least 1.
 */
export function editBlocks(blocks: RoutineBlock[], edit: BlockEdit): RoutineBlock[] {
  if ('exerciseId' in edit) {
    return swapExercise(blocks, edit)
  }

  const target = blocks[edit.blockIndex]
  if (!target) {
    return blocks
  }

  const replace = (next: RoutineBlock) =>
    next === target
      ? blocks
      : blocks.map((block, index) => (index === edit.blockIndex ? next : block))

  if ('sets' in edit) {
    return replace(withAmount(target, edit.sets))
  }

  if (!blockExercises(target)[edit.exerciseIndex]) {
    return blocks
  }

  return 'remove' in edit
    ? withoutExercise(blocks, edit)
    : replace(withTarget(target, edit.exerciseIndex, edit.value))
}
