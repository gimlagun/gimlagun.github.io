import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { equipmentIds, exerciseCatalogById, type EquipmentId } from '@/data/exercises'
import { blockExercises } from './blocks'
import { exerciseCatalogId, exerciseEquipment } from './exerciseRef'
import type { Exercise, Routine, RoutineBlock } from './routines'
import { isRecord } from './validators'

/**
 * Ids, weights and interval names are not what makes a routine a different one. Neither is the
 * order of the fields, which depends on where the block was built.
 */
function comparable(blocks: RoutineBlock[]): string {
  return JSON.stringify(blocks, function (this: { kind?: unknown }, key, value: unknown) {
    if (key === 'id' || key === 'weightKg' || (key === 'name' && this.kind === 'interval')) {
      return undefined
    }

    return isRecord(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value
  })
}

/** Whether two block lists differ in more than ids, weights and interval names. */
export function blocksChanged(first: RoutineBlock[], second: RoutineBlock[]): boolean {
  return comparable(first) !== comparable(second)
}

/** The equipment the catalog exercises of these blocks need, in the catalog's order. */
export function blocksEquipment(blocks: RoutineBlock[]): EquipmentId[] {
  const needed = new Set<EquipmentId>()

  for (const block of blocks) {
    const equipment =
      block.kind === 'interval' && block.catalogId
        ? (exerciseCatalogById.get(block.catalogId)?.equipment ?? [])
        : blockExercises(block).flatMap(exerciseEquipment)
    for (const id of equipment) {
      needed.add(id)
    }
  }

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

  // By exercise and not by place: the library may have moved, added or removed some.
  const weights = new Map<string, (number | null)[]>()
  for (const { ref, target } of stored.blocks.flatMap(blockExercises)) {
    const id = exerciseCatalogId(ref)
    if (id) {
      weights.set(id, [...(weights.get(id) ?? []), target.weightKg])
    }
  }

  const current = createRoutineFromDefault(library, language)
  const follow = (exercise: Exercise, blockId: string, index: number): Exercise => {
    const catalogId = exerciseCatalogId(exercise.ref) ?? ''
    const weightKg = weights.get(catalogId)?.shift() ?? exercise.target.weightKg
    return {
      ...exercise,
      id: `${blockId}:${index}:${catalogId}`,
      target: { ...exercise.target, weightKg },
    }
  }

  return {
    ...stored,
    name: current.name,
    description: current.description,
    blocks: current.blocks.map((block, blockIndex) => {
      const id = `${library.id}:${blockIndex}`
      if (block.kind === 'interval') {
        return { ...block, id }
      }
      if (block.kind === 'sets') {
        return { ...block, id, exercise: follow(block.exercise, id, 0) }
      }
      return {
        ...block,
        id,
        exercises: block.exercises.map((exercise, index) => follow(exercise, id, index)),
      }
    }),
  }
}
