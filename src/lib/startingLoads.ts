import { amountTop } from './blockHelpers'
import { catalogExercise, exerciseTakesWeight } from './exerciseRef'
import { matchesExercise, type PerformanceSource } from './history'
import { bestWeight } from './progression'
import type { PerformedItem, Routine } from './routines'
import type { RunLoads } from './runState'

/**
 * The weights a workout opens with: what the user lifted the last time they did this block,
 * unless the routine was edited since and says otherwise, for every target of the exercise. A
 * target without a weight may borrow one from elsewhere, but only from sets of at least as many
 * reps, so a heavy triple never becomes the weight for a set of ten.
 */
export function startingLoads(
  routine: Pick<Routine, 'blocks' | 'updatedAt'>,
  sources: readonly PerformanceSource[],
  language: string,
): RunLoads {
  const latestFirst = [...sources].sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
  const loads: RunLoads = {}

  for (const block of routine.blocks) {
    for (const exercise of block.exercises) {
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

      const rounds = exercise.targets.length
      let picked = false
      const weights = exercise.targets.map(({ metric, value, weightKg }, round) => {
        // With a weight for each round, every round follows its own.
        // A round added during a workout comes after them, and is not one of them.
        const roundOf = (item: PerformedItem) =>
          block.repeat.times > 1 ? item.roundIndex % rounds : item.roundIndex
        const here = last(
          (item) => item.blockId === block.id && (rounds === 1 || roundOf(item) === round),
        )
        // A weight logged before must not bring back a field the exercise does not have.
        if (!exerciseTakesWeight(exercise.ref, weightKg)) {
          return weightKg
        }

        let weight: number | null = null
        if (here && (weightKg === null || here.finishedAt > routine.updatedAt)) {
          weight = here.weight
        } else if (weightKg === null) {
          const asked = amountTop(value) ?? Infinity
          weight =
            last((item) => item.target.metric === metric && (item.actual.value ?? 0) >= asked)
              ?.weight ?? null
        }

        picked ||= weight !== null
        return weight ?? weightKg
      })

      if (picked) {
        loads[exercise.id] = weights
      }
    }
  }

  return loads
}
