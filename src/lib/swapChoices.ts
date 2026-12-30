import { alternativeExercises, type CatalogExercise } from '@/data/exercises'
import { swapFitsOptions, type GeneratorOptions } from './planGenerator'

/**
 * What can take the place of an exercise, closest first: its alternatives, less those that do not
 * fit the answers. With `near`, the alternatives of that exercise instead, for someone looking
 * further from one of them; never the exercise that would be replaced.
 */
export function swapChoices(
  current: CatalogExercise,
  options: GeneratorOptions | null,
  near: CatalogExercise = current,
): CatalogExercise[] {
  return alternativeExercises(near).filter(
    (entry) => entry.id !== current.id && (!options || swapFitsOptions(current, entry, options)),
  )
}
