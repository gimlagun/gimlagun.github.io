import { blockExercises } from './blocks'
import { exerciseCatalogId, exerciseName } from './exerciseRef'
import type { RoutineBlock } from './routines'

/** The distinct exercise names of the blocks, in the order they come. */
export function routineExerciseNames(blocks: RoutineBlock[], language: string): string[] {
  const names = blocks.flatMap((block) =>
    block.kind === 'interval'
      ? [block.name]
      : blockExercises(block).map((exercise) => exerciseName(exercise.ref, language)),
  )
  return [...new Set(names.filter((name) => name.trim() !== ''))]
}

/** The catalog exercise that stands for the routine: the first one the blocks have. */
export function routineFigureId(blocks: RoutineBlock[]): string | null {
  for (const block of blocks) {
    if (block.kind === 'interval') {
      if (block.catalogId) {
        return block.catalogId
      }
      continue
    }

    for (const exercise of blockExercises(block)) {
      const id = exerciseCatalogId(exercise.ref)
      if (id) {
        return id
      }
    }
  }

  return null
}
