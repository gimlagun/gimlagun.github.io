import { formatNumber } from './locale'
import { readJson, writeJson } from './storage'

export type WeightUnit = 'kg' | 'lb'

const UNITS_KEY = 'units'
const POUNDS_PER_KILOGRAM = 2.2046226218

export function readWeightUnit(): WeightUnit {
  const stored = readJson<WeightUnit | null>(UNITS_KEY, null)
  return stored === 'lb' ? 'lb' : 'kg'
}

export function setWeightUnit(unit: WeightUnit): void {
  writeJson(UNITS_KEY, unit)
}

/** Converts a stored kilogram value to the preferred unit for display. */
export function toDisplayWeight(weightKg: number | null, unit: WeightUnit): number | null {
  if (weightKg === null) {
    return null
  }

  return unit === 'kg' ? weightKg : Math.round(weightKg * POUNDS_PER_KILOGRAM * 10) / 10
}

/** Formats a stored kilogram weight in the preferred unit and app language. */
export function formatWeight(weightKg: number | null, unit: WeightUnit): string {
  const value = toDisplayWeight(weightKg, unit)
  return value === null ? '' : formatNumber(value)
}

/** Converts a value typed in the preferred unit back to kilograms for storage. */
export function toKilograms(weight: number | null, unit: WeightUnit): number | null {
  if (weight === null) {
    return null
  }

  return unit === 'kg' ? weight : Math.round((weight / POUNDS_PER_KILOGRAM) * 100) / 100
}
