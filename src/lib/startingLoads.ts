import { blockExercises } from './blocks'
import { catalogExercise, exerciseTakesWeight } from './exerciseRef'
import { matchesExercise, type PerformanceSource } from './history'
import { bestWeight } from './progression'
import type { PerformedItem, Routine, SessionLoads } from './routines'

/**
 * The weights a workout opens with: what the user lifted the last time they did this block,
 * unless the routine was edited since and says otherwise. An exercise with no weight of its own
 * may borrow one from elsewhere, but only from sets of at least as many reps, so a heavy triple
 * never becomes the weight for a set of ten.
 */
export function startingLoads(
  routine: Routine,
  sources: readonly PerformanceSource[],
  language: string,
): SessionLoads {
  const latestFirst = [...sources].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
  const loads: SessionLoads = {}

  for (const block of routine.blocks) {
    for (const exercise of blockExercises(block)) {
      const { metric, value, weightKg } = exercise.target
      // A weight logged before must not bring back a field the exercise does not have.
      if (!exerciseTakesWeight(exercise.ref, weightKg)) {
        continue
      }
      const assisted = catalogExercise(exercise.ref)?.assisted ?? false
      const last = (accepts: (item: PerformedItem) => boolean) => {
        for (const { finishedAt, items } of latestFirst) {
          const weights = items
            .filter((item) => matchesExercise(item, exercise, language) && accepts(item))
            .flatMap(({ actual }) => (actual.weightKg === null ? [] : [actual.weightKg]))
          const weight = bestWeight(weights, assisted)
          if (weight !== null) {
            return { finishedAt, weight }
          }
        }
        return null
      }

      const here = last((item) => item.blockId === block.id)
      if (here && (weightKg === null || here.finishedAt > routine.updatedAt)) {
        loads[exercise.id] = here.weight
      } else if (weightKg === null) {
        const elsewhere = last(
          (item) =>
            item.target.metric === metric && (item.actual.value ?? 0) >= (value ?? Infinity),
        )
        if (elsewhere) {
          loads[exercise.id] = elsewhere.weight
        }
      }
    }
  }

  return loads
}
