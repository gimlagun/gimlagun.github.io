import { copyNameOf, normalizeExerciseQuery } from '@/lib/planSource'
import type { Routine, RoutineInput } from '@/lib/routines'
import { countEvent } from '@/lib/usage'
import { useRoutines } from './useRoutines'

/**
 * Saves a library routine as one of the user's own, which they can change and the library no longer
 * updates. It gets a numbered name, so it is told apart from the original.
 */
export function useCopyRoutine(): (original: RoutineInput) => Routine {
  const { routines, createRoutine } = useRoutines()

  return ({ name, description, blocks }) => {
    const taken = new Set([name, ...routines.map((item) => item.name)].map(normalizeExerciseQuery))
    const copy = createRoutine({
      name: copyNameOf(name, (value) => taken.has(normalizeExerciseQuery(value))),
      description,
      blocks,
      libraryRoutineId: null,
    })
    countEvent('routine-library')
    return copy
  }
}
