import {
  alternativeExercises,
  exerciseCatalogById,
  type CatalogExercise,
  type EquipmentId,
} from '@/data/exercises'
import { equipmentPresets, jumpIds, powerIds } from '@/data/planTemplates'
import { blockExercises } from './blocks'
import {
  catalogExercise,
  exerciseEquipment,
  exerciseLoadKind,
  exerciseTakesWeight,
} from './exerciseRef'
import { swapFitsOptions, type GeneratorOptions } from './planGenerator'
import { catalogExerciseRef, type Exercise, type RoutineBlock } from './routines'
import { editBlocks } from './swapExercise'

export type EquipmentReplacement = {
  blocks: RoutineBlock[]
  /** Catalog ids, in the order of the routine. */
  replaced: { from: string; to: string }[]
  /** Catalog ids that still need the equipment, because nothing suitable replaces them. */
  kept: string[]
  /** Catalog ids that go on without the weight, which was optional. */
  unloaded: string[]
}

const explosiveIds: ReadonlySet<string> = new Set([...powerIds, ...jumpIds])

/** Done against a weight. A push-up may be given one, but it is not what makes it work. */
function isLoaded(entry: CatalogExercise): boolean {
  const ref = catalogExerciseRef(entry.id)
  return exerciseTakesWeight(ref) && exerciseLoadKind(ref) === 'external'
}

function replacementFor(
  current: CatalogExercise,
  exercise: Exercise,
  available: ReadonlySet<EquipmentId>,
  used: ReadonlySet<string>,
  options: GeneratorOptions | null,
): CatalogExercise | undefined {
  const candidates = alternativeExercises(current).filter(
    (entry) =>
      !used.has(entry.id) &&
      entry.metric === exercise.target.metric &&
      entry.level <= current.level &&
      entry.equipment.every((id) => available.has(id)) &&
      (!explosiveIds.has(entry.id) || explosiveIds.has(current.id)) &&
      (!options || swapFitsOptions(current, entry, { ...options, equipment: [...available] })),
  )
  const distance = (entry: CatalogExercise) =>
    (entry.pattern === current.pattern ? 0 : 2) + (isLoaded(current) && !isLoaded(entry) ? 1 : 0)

  // The sort is stable: ties keep the order of the catalog's alternatives, closest first.
  return candidates.sort((a, b) => distance(a) - distance(b))[0]
}

/**
 * The blocks for someone who does not have `missing`: each exercise that needs it is swapped for the
 * closest one that is no harder and only needs what the routine already uses, `owned`, or nothing.
 * Nothing in `ruledOut`, what they said before, comes back. Jumps never stand in for other work. Without a weight, the reps go up to the catalog's:
 * five heavy squats are not five air squats.
 */
export function withoutEquipment(
  blocks: RoutineBlock[],
  missing: EquipmentId,
  {
    ruledOut = [],
    owned,
    options,
  }: {
    ruledOut?: readonly EquipmentId[]
    owned: readonly EquipmentId[]
    options: GeneratorOptions | null
  },
): EquipmentReplacement {
  const entries = blocks.flatMap((block) =>
    blockExercises(block).flatMap((exercise) => catalogExercise(exercise.ref) ?? []),
  )
  const available = new Set<EquipmentId>([
    ...equipmentPresets.none,
    ...owned,
    ...blocks.flatMap(blockExercises).flatMap(exerciseEquipment),
  ])
  for (const id of [missing, ...ruledOut]) {
    available.delete(id)
  }

  const needsMissing = (entry: CatalogExercise) => entry.equipment.includes(missing)
  const used = new Set(entries.map((entry) => entry.id))
  const replaced: EquipmentReplacement['replaced'] = []
  const kept: string[] = []
  const unloaded: string[] = []
  let next = blocks

  blocks.forEach((block, blockIndex) => {
    if (block.kind === 'interval') {
      const entry = block.catalogId ? exerciseCatalogById.get(block.catalogId) : undefined
      if (entry && needsMissing(entry)) {
        kept.push(entry.id)
      }
      return
    }

    blockExercises(block).forEach((exercise, exerciseIndex) => {
      const current = catalogExercise(exercise.ref)
      if (!current) {
        return
      }
      if (!needsMissing(current)) {
        // It only added load: the same exercise goes on without the weight.
        if (exerciseEquipment(exercise).includes(missing)) {
          next = editBlocks(next, { blockIndex, exerciseIndex, exerciseId: current.id })
          unloaded.push(current.id)
        }
        return
      }

      // An exercise that comes twice gets the same replacement both times.
      const before = replaced.find(({ from }) => from === current.id)
      const entry = before
        ? exerciseCatalogById.get(before.to)
        : replacementFor(current, exercise, available, used, options)
      if (!entry) {
        kept.push(current.id)
        return
      }

      next = editBlocks(next, { blockIndex, exerciseIndex, exerciseId: entry.id })
      if (isLoaded(current) && !isLoaded(entry) && entry.defaultValue > exercise.target.value) {
        next = editBlocks(next, { blockIndex, exerciseIndex, value: entry.defaultValue })
      }
      if (!before) {
        used.add(entry.id)
        replaced.push({ from: current.id, to: entry.id })
      }
    })
  })

  return { blocks: next, replaced, kept: [...new Set(kept)], unloaded: [...new Set(unloaded)] }
}
