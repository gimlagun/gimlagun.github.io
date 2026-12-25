import { exerciseCatalogById, type CatalogExercise } from '@/data/exercises'
import { blockOnTheClock, stationChangeSeconds } from './blockClock'
import { blockEstimatedSeconds, blockExercises, exerciseSeconds } from './blocks'
import { exerciseTakesWeight } from './exerciseRef'
import { catalogExerciseRef, type Exercise, type RoutineBlock } from './routines'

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
      warmup: exerciseTakesWeight(catalogExerciseRef(entry.id))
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
