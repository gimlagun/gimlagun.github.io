// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { equipmentIds, muscleIds, sportIds } from '@/data/exercises'
import en from '@/i18n/locales/en.json'
import es from '@/i18n/locales/es.json'
import eu from '@/i18n/locales/eu.json'

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) {
    return [prefix]
  }

  return Object.entries(value).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  )
}

describe('locale catalogs', () => {
  const reference = flattenKeys(en).sort()

  it.each([
    ['es', es],
    ['eu', eu],
  ])('%s has the same keys as en', (_locale, catalog) => {
    expect(flattenKeys(catalog).sort()).toEqual(reference)
  })

  it.each([
    ['en', en],
    ['es', es],
    ['eu', eu],
  ])('%s labels every muscle, sport and piece of equipment', (_locale, catalog) => {
    for (const muscle of muscleIds) {
      expect(catalog.catalog.muscles[muscle].trim()).not.toBe('')
    }
    for (const sport of sportIds) {
      expect(catalog.catalog.sports[sport].trim()).not.toBe('')
    }
    for (const equipment of equipmentIds) {
      expect(catalog.catalog.equipment[equipment].trim()).not.toBe('')
    }
  })
})
