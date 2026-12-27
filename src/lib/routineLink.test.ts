// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { createCircuitBlock, createSetsBlock } from './blocks'
import { blocksChanged } from './libraryVersion'
import { catalogExerciseRef, createExercise, customExerciseRef } from './routines'
import {
  codeFromHash,
  decodeRoutine,
  encodeRoutine,
  hasWeights,
  pathFromLink,
  type SharedRoutine,
} from './routineLink'

const weighted: SharedRoutine = {
  name: 'Lunes 💪',
  description: 'Con peso',
  blocks: [
    createSetsBlock({
      exercise: createExercise({
        ref: catalogExerciseRef('bench-press'),
        target: { metric: 'reps', value: 5, weightKg: 62.5 },
      }),
      warmup: [{ value: 8, weightKg: 40 }],
    }),
    createCircuitBlock({
      exercises: [createExercise({ ref: customExerciseRef('Trineo', 'Empujar') })],
    }),
  ],
}

async function encoded(routine: SharedRoutine, includeWeights = false): Promise<string> {
  const code = await encodeRoutine(routine, { includeWeights })
  if (!code) {
    throw new Error('Expected a code')
  }
  return code
}

async function decoded(code: string): Promise<SharedRoutine> {
  const read = await decodeRoutine(code)
  if (read.kind !== 'routine') {
    throw new Error(`Expected a routine, got ${read.kind}`)
  }
  return read.routine
}

/** A code for any value, as someone could write it by hand. */
async function forged(value: unknown): Promise<string> {
  return encoded(value as SharedRoutine, true)
}

describe('routine links', () => {
  it('carries every library routine unchanged', async () => {
    for (const library of defaultRoutines) {
      const routine = createRoutineFromDefault(library, 'es')
      const code = await encoded(routine)
      const copy = await decoded(code)

      expect(code).toMatch(/^1[\w-]+$/)
      expect(copy.name).toBe(routine.name)
      expect(copy.description).toBe(routine.description)
      expect(blocksChanged(copy.blocks, routine.blocks), library.id).toBe(false)
    }
  })

  it('gives the copy ids of its own', async () => {
    const copy = await decoded(await encoded(weighted))
    const ids = (routine: SharedRoutine) =>
      [...JSON.stringify(routine).matchAll(/"id":"([^"]+)"/g)].map((match) => match[1])

    expect(ids(copy)).toHaveLength(ids(weighted).length)
    expect(new Set([...ids(copy), ...ids(weighted)]).size).toBe(ids(weighted).length * 2)
  })

  it('leaves out weights, warm-up ones too, unless asked', async () => {
    expect(hasWeights(weighted.blocks)).toBe(true)
    const without = await decoded(await encoded(weighted))
    expect(hasWeights(without.blocks)).toBe(false)
    expect(without.name).toBe('Lunes 💪')

    const [block] = (await decoded(await encoded(weighted, true))).blocks
    expect(block).toMatchObject({
      exercise: { target: { weightKg: 62.5 } },
      warmup: [{ value: 8, weightKg: 40 }],
    })
  })

  it('refuses a routine that is too long', async () => {
    const description = 'x'.repeat(70_000)
    expect(await encodeRoutine({ ...weighted, description }, { includeWeights: false })).toBeNull()
  })

  it('reports damaged codes', async () => {
    const code = await encoded(weighted)
    const damaged = [
      code.slice(0, -10),
      '1',
      '1!!',
      'hello',
      '1'.repeat(20_000),
      await forged({ ...weighted, blocks: [] }),
      await forged({ ...weighted, name: ' ' }),
      await forged({ ...weighted, blocks: [null] }),
      await forged({ ...weighted, blocks: [{ kind: 'sets', sets: 3 }] }),
      await forged([]),
    ]
    for (const value of damaged) {
      expect(await decodeRoutine(value), value.slice(0, 40)).toEqual({ kind: 'damaged' })
    }
  })

  it('stops unpacking a code that grows too much', async () => {
    const zeros = new Blob([new Uint8Array(5_000_000)])
    const packed = await new Response(
      new Response(zeros).body?.pipeThrough(new CompressionStream('deflate-raw')),
    ).arrayBuffer()
    const binary = Array.from(new Uint8Array(packed), (byte) => String.fromCharCode(byte)).join('')
    const code = `1${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`

    expect(code.length).toBeLessThan(16_000)
    expect(await decodeRoutine(code)).toEqual({ kind: 'damaged' })
  })

  it('tells what a newer version made', async () => {
    const exercise = createExercise({ ref: catalogExerciseRef('from-the-future') })
    const newer = [
      '2abc',
      await forged({ ...weighted, blocks: [{ kind: 'tabata' }] }),
      await forged({ ...weighted, blocks: [createSetsBlock({ exercise })] }),
    ]
    for (const value of newer) {
      expect(await decodeRoutine(value)).toEqual({ kind: 'unsupported' })
    }
  })

  it('brings numbers into the range of the editor', async () => {
    const code = await forged({
      ...weighted,
      blocks: [
        createSetsBlock({
          sets: 1e9,
          exercise: createExercise({ ref: customExerciseRef('Sled') }),
        }),
      ],
    })
    expect((await decoded(code)).blocks[0]).toMatchObject({ sets: 100 })
  })

  it('finds the link in a pasted message', () => {
    expect(pathFromLink('Prueba esto: https://gimlagun.github.io/shared#r=1ab-c_d. ¡Suerte!')).toBe(
      '/shared#r=1ab-c_d',
    )
    expect(pathFromLink('https://gimlagun.github.io/library/push-day')).toBe('/library/push-day')
    expect(pathFromLink('https://example.com')).toBeNull()
    expect(codeFromHash('#r=1ab')).toBe('1ab')
    expect(codeFromHash('')).toBeNull()
  })
})
