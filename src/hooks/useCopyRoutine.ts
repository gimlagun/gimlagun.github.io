import { isFromLibrary } from '@/lib/libraryVersion'
import { copyNameOf, normalizeExerciseQuery } from '@/lib/planSource'
import type { Routine, RoutineInput } from '@/lib/routines'
import { countEvent } from '@/lib/usage'
import { useRoutines } from './useRoutines'

/**
 * Saves a copy of a routine, the library's or the user's, as a new one of the user's own, which they
 * can change and the library does not update. It gets a numbered name, so it is told apart from the original.
 */
export function useCopyRoutine(): (original: RoutineInput) => Routine {
  const { routines, createRoutine } = useRoutines()

  return ({ name, description, blocks, libraryRoutineId = null, readySeconds }) => {
    const taken = new Set([name, ...routines.map((item) => item.name)].map(normalizeExerciseQuery))
    const copy = createRoutine({
      name: copyNameOf(name, (value) => taken.has(normalizeExerciseQuery(value))),
      description,
      blocks,
      libraryRoutineId: null,
      ...(readySeconds === undefined ? {} : { readySeconds }),
    })
    // A copy of the user's own routine comes from none of the counted places.
    if (isFromLibrary({ libraryRoutineId })) {
      countEvent('routine-library')
    }
    return copy
  }
}
