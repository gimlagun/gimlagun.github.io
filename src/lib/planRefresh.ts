import { alternativeExercises, type CatalogExercise, type EquipmentId } from '@/data/exercises'
import { blockExercises } from './blocks'
import { catalogExercise } from './exerciseRef'
import { swapFitsOptions, type GeneratorOptions } from './planGenerator'
import { createRng, hashString } from './random'
import type { Exercise, Routine } from './routines'
import type { ExerciseSwap } from './swapExercise'

/** Names an exercise of a plan. A copied routine has the Exercise ids of the original. */
export function planExerciseKey(routine: Pick<Routine, 'id'>, exercise: Exercise): string {
  return `${routine.id}:${exercise.id}`
}

/** What an exercise is lifted against. Cables count as machines; supports only when alone. */
function equipmentKinds({ equipment }: CatalogExercise): EquipmentId[] {
  const main = equipment.filter((id) => id !== 'bench' && id !== 'wall' && id !== 'box')
  return (main.length > 0 ? main : equipment).map((id) => (id === 'cable' ? 'machine' : id))
}

function sameEquipment(a: CatalogExercise, b: CatalogExercise): boolean {
  const kinds = equipmentKinds(b)
  return equipmentKinds(a).some((kind) => kinds.includes(kind))
}

/**
 * Close alternatives for the catalog exercises of a plan's routines, one list of swaps per routine
 * (in the order given). An alternative must fit the plan's answers, be measured the same way (so
 * the reps or seconds stay) and be used neither in the plan nor by another swap. Alternatives with
 * the same kind of equipment go first: others are only used when there is none. Custom exercises,
 * intervals and exercises without a candidate stay.
 *
 * Each exercise chooses from the seed and its own key, and choices are reserved for every exercise
 * before the kept ones (by `planExerciseKey`) are dropped: keeping one never changes what the
 * others got.
 */
export function refreshSwaps(
  routines: readonly Pick<Routine, 'id' | 'blocks'>[],
  options: GeneratorOptions,
  seed: number,
  keptKeys: readonly string[],
): ExerciseSwap[][] {
  const used = new Set<string>()
  for (const routine of routines) {
    for (const block of routine.blocks) {
      for (const exercise of blockExercises(block)) {
        const entry = catalogExercise(exercise.ref)
        if (entry) {
          used.add(entry.id)
        }
      }
    }
  }

  const kept = new Set(keptKeys)

  return routines.map((routine) =>
    routine.blocks.flatMap((block, blockIndex) =>
      blockExercises(block).flatMap((exercise, exerciseIndex): ExerciseSwap[] => {
        const entry = catalogExercise(exercise.ref)
        if (!entry) {
          return []
        }

        const candidates = alternativeExercises(entry).filter(
          (alternative) =>
            !used.has(alternative.id) &&
            alternative.metric === exercise.target.metric &&
            swapFitsOptions(entry, alternative, options),
        )
        const similar = candidates.filter((alternative) => sameEquipment(entry, alternative))
        const key = planExerciseKey(routine, exercise)
        const chosen = createRng(hashString(`${seed}:${key}`)).pick(
          similar.length > 0 ? similar : candidates,
        )
        if (!chosen) {
          return []
        }

        used.add(chosen.id)
        return kept.has(key) ? [] : [{ blockIndex, exerciseIndex, exerciseId: chosen.id }]
      }),
    ),
  )
}
