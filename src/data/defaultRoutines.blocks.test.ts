import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { isBlock } from '@/lib/blockValidation'
import type { Block } from '@/lib/blockModel'
import hashes from './defaultRoutines.hashes.json'

/**
 * What the library gives, block by block, as a hash for each routine in the three languages. They
 * were taken from the conversion of the old library, so the new blocks are the ones its routines
 * had. When a routine of the library is meant to change, copy its new hash from the failure into
 * `defaultRoutines.hashes.json`.
 */

const languages = ['en', 'es', 'eu']

/** The blocks with ids replaced by their position and keys in a fixed order. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonical)
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([key, item]) => [key, canonical(item)]),
    )
  }
  return value
}

function positioned(blocks: Block[]): unknown {
  return canonical(
    blocks.map((block, blockIndex) => ({
      ...block,
      id: `b${blockIndex}`,
      exercises: block.exercises.map((exercise, index) => ({
        ...exercise,
        id: `b${blockIndex}e${index}`,
      })),
    })),
  )
}

/** FNV-1a: enough to notice any change, and short enough to keep in a file. */
function hash(text: string): string {
  let result = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    result = Math.imul(result ^ text.charCodeAt(index), 0x01000193) >>> 0
  }
  return result.toString(16).padStart(8, '0')
}

function hashOf(id: string): string {
  const library = defaultRoutines.find((routine) => routine.id === id)
  const text = languages
    .map((language) =>
      library ? JSON.stringify(positioned(createRoutineFromDefault(library, language).blocks)) : '',
    )
    .join('\n')
  return hash(text)
}

describe('the blocks of the library', () => {
  it('are the ones of the routines before the new model, in every language', () => {
    const current = Object.fromEntries(
      defaultRoutines.map((routine) => [routine.id, hashOf(routine.id)]),
    )
    expect(current).toEqual(hashes)
  })

  it('are valid blocks with ids of their own', () => {
    for (const library of defaultRoutines) {
      const { blocks } = createRoutineFromDefault(library, 'en')
      expect(blocks.every(isBlock), library.id).toBe(true)
      const ids = blocks.flatMap((block) => [block.id, ...block.exercises.map(({ id }) => id)])
      expect(new Set(ids).size, library.id).toBe(ids.length)
    }
  })
})
