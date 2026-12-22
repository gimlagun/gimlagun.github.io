import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import es from './locales/es.json'
import eu from './locales/eu.json'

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
})
