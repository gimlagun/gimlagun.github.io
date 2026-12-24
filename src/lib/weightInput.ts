import { MAX_WEIGHT_KG } from './limits'
import { toDisplayWeight, type WeightUnit } from './units'

/** The largest weight a weight input accepts, in the unit it displays. */
export function weightInputMax(unit: WeightUnit): number {
  return toDisplayWeight(MAX_WEIGHT_KG, unit) ?? MAX_WEIGHT_KG
}
