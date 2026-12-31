import { describe, expect, it } from 'vitest'
import { deleteAllData } from './backup'
import { readAllRaw, writeJson } from './storage'

/** Every stored key goes in one of these lists: what "Delete everything" clears, and what it keeps. */
const CLEARED = [
  'active-workout',
  'backup-status',
  'favoriteExercises',
  'form-drafts',
  'install-invitation',
  'loggedResults',
  'planGeneratorOptions',
  'plans',
  'profile',
  'quarantine',
  'routineGeneratorOptions',
  'routines',
  'sessions',
  'starter',
  'sync',
  'visit-reason-answered',
]
/** Settings of the device, not data about the user. */
const KEPT = ['lang', 'ready-seconds', 'sound', 'theme', 'units', 'voice']

const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** The keys given to `writeJson`, as a literal or as a constant of the same file. */
function writtenKeys(): string[] {
  return Object.entries(sources).flatMap(([path, code]) =>
    [...code.matchAll(/(?<!function )\bwriteJson(?:<[^(]*>)?\(\s*([^,\s]+)/g)].map(
      ([, key = '']) => {
        const literal = /^'(.+)'$/.exec(key) ?? new RegExp(`const ${key} = '(.+)'`).exec(code)
        return literal?.[1] ?? `${path}: cannot tell which key ${key} is`
      },
    ),
  )
}

describe('stored keys', () => {
  it('are all listed as cleared or kept by delete-all', () => {
    expect([...new Set(writtenKeys())].sort()).toEqual([...CLEARED, ...KEPT].sort())
  })

  it('are gone after delete-all, except the device settings', () => {
    for (const key of [...CLEARED, ...KEPT]) {
      writeJson(key, 'stored')
    }

    deleteAllData()

    expect(Object.keys(readAllRaw()).sort()).toEqual(KEPT)
  })
})
