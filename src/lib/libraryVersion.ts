import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { equipmentIds, type EquipmentId } from '@/data/exercises'
import type { Block, Exercise } from './blockModel'
import { exerciseCatalogId, exerciseEquipment } from './exerciseRef'
import type { Routine } from './routines'
import { isRecord } from './validators'

/**
 * Ids and weights are not what makes a routine a different one. Neither are the names of catalog
 * exercises, which a library interval carries in the language it was made in, nor the order of the
 * fields, which depends on where the block was built.
 */
function comparable(blocks: Block[]): string {
  return JSON.stringify(blocks, function (this: { source?: unknown }, key, value: unknown) {
    if (key === 'id' || key === 'weightKg' || (key === 'name' && this.source === 'catalog')) {
      return undefined
    }

    return isRecord(value) && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value
  })
}

/** Whether two block lists differ in more than ids, weights and names of catalog exercises. */
export function blocksChanged(first: Block[], second: Block[]): boolean {
  return comparable(first) !== comparable(second)
}

/** The equipment the catalog exercises of these blocks need, in the catalog's order. */
export function blocksEquipment(blocks: Block[]): EquipmentId[] {
  const needed = new Set<EquipmentId>(
    blocks.flatMap((block) => block.exercises.flatMap(exerciseEquipment)),
  )
  return equipmentIds.filter((id) => needed.has(id))
}

/**
 * Whether the library owns this routine, so the user can only copy it. One whose library routine no
 * longer exists is the user's.
 */
export function isFromLibrary(routine: Pick<Routine, 'libraryRoutineId'>): boolean {
  return Boolean(routine.libraryRoutineId && libraryRoutine(routine.libraryRoutineId))
}

/**
 * A stored routine as the app shows it: one from the library has the library's current name,
 * description and blocks, with the weights the user saved for its exercises. Ids are the same on
 * every read, so a workout can find its exercises again.
 */
export function followLibrary(stored: Routine, language: string): Routine {
  const library = stored.libraryRoutineId ? libraryRoutine(stored.libraryRoutineId) : undefined
  if (!library) {
    return stored
  }

  // By exercise and not by place: the library may have moved, added or removed some. The weights
  // of each occurrence go in the order of its targets.
  const weights = new Map<string, (number | null)[][]>()
  for (const { ref, targets } of stored.blocks.flatMap((block) => block.exercises)) {
    const id = exerciseCatalogId(ref)
    if (id) {
      weights.set(id, [...(weights.get(id) ?? []), targets.map((target) => target.weightKg)])
    }
  }

  const current = createRoutineFromDefault(library, language)
  const follow = (exercise: Exercise, blockId: string, index: number): Exercise => {
    const catalogId = exerciseCatalogId(exercise.ref) ?? ''
    const saved = weights.get(catalogId)?.shift()
    // Target by target when the library still has as many; one weight for all when it was one.
    const weightAt = (target: number): number | null | undefined =>
      saved?.length === exercise.targets.length
        ? saved[target]
        : saved?.length && saved.every((weight) => weight === saved[0])
          ? saved[0]
          : undefined
    return {
      ...exercise,
      id: `${blockId}:${index}:${catalogId}`,
      targets: exercise.targets.map((target, at) => ({
        ...target,
        // No saved weight: the one of the library, which it may have added since.
        weightKg: weightAt(at) ?? target.weightKg,
      })),
    }
  }

  return {
    ...stored,
    name: current.name,
    description: current.description,
    blocks: current.blocks.map((block, blockIndex) => {
      const id = `${library.id}:${blockIndex}`
      return {
        ...block,
        id,
        exercises: block.exercises.map((exercise, index) => follow(exercise, id, index)),
      }
    }),
  }
}
