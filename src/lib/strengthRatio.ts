import { exerciseCatalogById } from '@/data/exercises'
import type { ExerciseProgress } from './progression'

/**
 * The estimated one-rep max in body weights. Only barbell lifts that are not assisted: a dumbbell
 * load may be per hand or both, a pull-up's is added weight and machines do not compare.
 */
export function strengthRatio(
  exercise: Pick<ExerciseProgress, 'key' | 'assisted' | 'bestOneRepMaxKg'>,
  bodyWeightKg: number | null,
): number | null {
  const catalog = exerciseCatalogById.get(exercise.key)
  if (
    !bodyWeightKg ||
    exercise.assisted ||
    exercise.bestOneRepMaxKg === null ||
    !catalog?.equipment.includes('barbell')
  ) {
    return null
  }

  return exercise.bestOneRepMaxKg / bodyWeightKg
}
