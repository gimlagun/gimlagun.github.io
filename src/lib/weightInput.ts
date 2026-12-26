import { catalogExercise } from './exerciseRef'
import { MAX_WEIGHT_KG } from './limits'
import type { ExerciseRef } from './routines'
import { toDisplayWeight, type WeightUnit } from './units'

/** The largest weight a weight input accepts, in the unit it displays. */
export function weightInputMax(unit: WeightUnit): number {
  return toDisplayWeight(MAX_WEIGHT_KG, unit) ?? MAX_WEIGHT_KG
}

/**
 * How much one tap changes a weight, in the unit it displays. Dumbbells come in small jumps; a
 * bar or a machine goes up by its plates.
 */
export function weightInputStep(ref: ExerciseRef | undefined, unit: WeightUnit): number {
  const catalog = ref && catalogExercise(ref)
  const equipment = [...(catalog?.equipment ?? []), ...(catalog?.optionalEquipment ?? [])]
  if (equipment.includes('dumbbell') && !equipment.includes('barbell')) {
    return unit === 'kg' ? 0.5 : 1
  }

  return unit === 'kg' ? 2.5 : 5
}
