import type { Block } from './blockModel'
import { exerciseCatalogId, exerciseName } from './exerciseRef'

/** The distinct exercise names of the blocks, in the order they come. */
export function routineExerciseNames(blocks: Block[], language: string): string[] {
  const names = blocks.flatMap((block) =>
    block.exercises.map((exercise) => exerciseName(exercise.ref, language)),
  )
  return [...new Set(names.filter((name) => name.trim() !== ''))]
}

/** The catalog exercise that stands for the routine: the first one the blocks have. */
export function routineFigureId(blocks: Block[]): string | null {
  for (const block of blocks) {
    for (const exercise of block.exercises) {
      const id = exerciseCatalogId(exercise.ref)
      if (id) {
        return id
      }
    }
  }

  return null
}
