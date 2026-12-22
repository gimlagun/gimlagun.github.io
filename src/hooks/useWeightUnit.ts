import { useState } from 'react'
import { readWeightUnit, type WeightUnit } from '../lib/units'

/**
 * Preferred weight unit, read once per mount. Settings changes apply the next
 * time a screen mounts.
 */
export function useWeightUnit(): WeightUnit {
  const [unit] = useState<WeightUnit>(readWeightUnit)
  return unit
}
