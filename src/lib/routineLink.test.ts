// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { createBlock, createExercise, createFormat, createTarget } from './blockHelpers'
import type { Block } from './blockModel'
import { isBlock } from './blockValidation'
import { blocksChanged } from './libraryVersion'
import { catalogExerciseRef, customExerciseRef } from './routines'
import {
  createExercise as createOldExercise,
  createSetsBlock as createOldSetsBlock,
  createIntervalBlock as createOldIntervalBlock,
} from './upgrade/oldFactories'
import { libraryAsSaved } from './upgrade/fixtures'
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
    createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      {
        exercises: [
          createExercise({
            ref: catalogExerciseRef('bench-press'),
            warmup: [{ value: 8, weightKg: 40 }],
            targets: [
              createTarget({ value: 5, weightKg: 62.5 }),
              createTarget({ value: { min: 3, max: 5 }, weightKg: 65, rpe: 8 }),
              createTarget({ value: { min: 3, max: null }, weightKg: 67.5 }),
            ],
          }),
        ],
        repeat: { times: 2, restSeconds: 30 },
      },
    ),
    createBlock(
      { kind: 'timed', rounds: 4, workSeconds: 30, restSeconds: 10, restBetweenRounds: null },
      {
        exercises: [
          createExercise({
            ref: customExerciseRef('Trineo', 'Empujar'),
            sides: 'inTurn',
            note: '3 s abajo',
            targets: [createTarget({ metric: 'time', value: null })],
            workSeconds: 40,
          }),
        ],
        readySeconds: 20,
      },
    ),
    createBlock(
      { kind: 'forTime', rounds: 1, capSeconds: null },
      { exercises: [createExercise({ ref: customExerciseRef('Burpees') })] },
    ),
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

async function pack(text: string, format: string): Promise<string> {
  const bytes = new TextEncoder().encode(text)
  const packed = await new Response(
    new Response(new Blob([bytes])).body?.pipeThrough(new CompressionStream('deflate-raw')),
  ).arrayBuffer()
  const binary = Array.from(new Uint8Array(packed), (byte) => String.fromCharCode(byte)).join('')
  return `${format}${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`
}

/** A code for any value, as someone could write it by hand: nothing is left out. */
async function forged(value: unknown): Promise<string> {
  return pack(JSON.stringify(value), '2')
}

describe('routine links', () => {
  it('carries every library routine unchanged', async () => {
    for (const library of defaultRoutines) {
      const routine = createRoutineFromDefault(library, 'es')
      const code = await encoded(routine)
      const copy = await decoded(code)

      expect(code).toMatch(/^2[\w-]+$/)
      expect(copy.name).toBe(routine.name)
      expect(copy.description).toBe(routine.description)
      expect(blocksChanged(copy.blocks, routine.blocks), library.id).toBe(false)
    }
  })

  it('keeps everything else of the blocks, and puts the defaults back', async () => {
    const copy = await decoded(await encoded(weighted, true))
    const strip = (blocks: Block[]) =>
      JSON.parse(
        JSON.stringify(blocks, (key, value: unknown) => (key === 'id' ? undefined : value)),
      ) as unknown

    expect(strip(copy.blocks)).toEqual(strip(weighted.blocks))
    expect(copy.blocks.every(isBlock)).toBe(true)
  })

  it('leaves out ids and every default, to stay short', async () => {
    const plain: SharedRoutine = {
      name: 'P',
      description: '',
      blocks: [
        createBlock(
          { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
          { exercises: [createExercise({ ref: catalogExerciseRef('push-up') })] },
        ),
      ],
    }
    const code = await encoded(plain)
    const bytes = Uint8Array.from(
      atob(code.slice(1).replaceAll('-', '+').replaceAll('_', '/')),
      (c) => c.charCodeAt(0),
    )
    const text = await new Response(
      new Response(new Blob([bytes])).body?.pipeThrough(new DecompressionStream('deflate-raw')),
    ).text()

    for (const left of [
      '"id"',
      'weightKg',
      'rpe',
      '"sides"',
      '"note"',
      '"warmup"',
      'workSeconds',
      'readySeconds',
      '"repeat"',
      '"name":null',
    ]) {
      expect(text, left).not.toContain(left)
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
    expect(block?.exercises[0]?.targets.map((target) => target.weightKg)).toEqual([62.5, 65, 67.5])
    expect(block?.exercises[0]?.warmup).toEqual([{ value: 8, weightKg: 40 }])
  })

  it('refuses a routine that is too long', async () => {
    const description = 'x'.repeat(70_000)
    expect(await encodeRoutine({ ...weighted, description }, { includeWeights: false })).toBeNull()
  })

  it('reports damaged codes', async () => {
    const code = await encoded(weighted)
    const damaged = [
      code.slice(0, -10),
      '2',
      '2!!',
      'hello',
      '2'.repeat(20_000),
      await forged({ ...weighted, blocks: [] }),
      await forged({ ...weighted, name: ' ' }),
      await forged({ ...weighted, blocks: [null] }),
      await forged({ ...weighted, blocks: [{ exercises: [] }] }),
      await forged({ ...weighted, blocks: [{ ...weighted.blocks[0], exercises: [] }] }),
      await forged({
        ...weighted,
        blocks: [{ ...weighted.blocks[0], format: { kind: 'untilDone', rounds: 'many' } }],
      }),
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
    const code = `2${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`

    expect(code.length).toBeLessThan(16_000)
    expect(await decodeRoutine(code)).toEqual({ kind: 'damaged' })
  })

  it('tells what a newer version made', async () => {
    const exercise = createExercise({ ref: catalogExerciseRef('from-the-future') })
    const [first] = weighted.blocks
    const newer = [
      '3abc',
      await forged({ ...weighted, blocks: [{ ...first, format: { kind: 'tabata' } }] }),
      await forged({
        ...weighted,
        blocks: [createBlock(createFormat('untilDone'), { exercises: [exercise] })],
      }),
    ]
    for (const value of newer) {
      expect(await decodeRoutine(value)).toEqual({ kind: 'unsupported' })
    }
  })

  it('brings numbers into the range of the editor', async () => {
    const code = await forged({
      ...weighted,
      blocks: [
        createBlock(
          { kind: 'untilDone', rounds: 1e9, restBetweenExercises: 0, restBetweenRounds: 1e9 },
          {
            exercises: [
              createExercise({
                ref: customExerciseRef('Sled'),
                targets: [createTarget({ value: { min: 1e9, max: 1e10 }, weightKg: 1e9 })],
              }),
            ],
          },
        ),
      ],
    })
    expect((await decoded(code)).blocks[0]).toMatchObject({
      format: { rounds: 100, restBetweenRounds: 86_400 },
      exercises: [{ targets: [{ value: { min: 100_000, max: 100_000 }, weightKg: 1000 }] }],
    })
  })

  it('refuses what the editor refuses', async () => {
    const rounds2 = {
      kind: 'untilDone',
      rounds: 2,
      restBetweenExercises: 0,
      restBetweenRounds: 0,
    } as const
    const row = (targets: ReturnType<typeof createTarget>[]) =>
      createBlock(rounds2, {
        exercises: [createExercise({ ref: customExerciseRef('Row'), targets })],
      })

    // A range that goes backwards; three targets for two rounds.
    for (const block of [
      row([createTarget({ value: { min: 8, max: 6 } })]),
      row([createTarget(), createTarget(), createTarget()]),
    ]) {
      expect(await decodeRoutine(await forged({ ...weighted, blocks: [block] }))).toEqual({
        kind: 'damaged',
      })
    }
  })

  it('finds the link in a pasted message', () => {
    expect(pathFromLink('Prueba esto: https://gimlagun.github.io/shared#r=2ab-c_d. ¡Suerte!')).toBe(
      '/shared#r=2ab-c_d',
    )
    expect(pathFromLink('https://gimlagun.github.io/library/push-day')).toBe('/library/push-day')
    expect(
      pathFromLink('Mira: https://gimlagun.github.io/es/rutinas/dia-de-empuje. ¡Suerte!'),
    ).toBe('/library/push-day')
    expect(pathFromLink('https://gimlagun.github.io/es/planes/los-tres-grandes')).toBeNull()
    expect(pathFromLink('https://example.com')).toBeNull()
    expect(codeFromHash('#r=2ab')).toBe('2ab')
    expect(codeFromHash('')).toBeNull()
  })
})

describe('links of format 1, from before the new blocks', () => {
  /** What a link of format 1 held: no ids, and no null weights. */
  const leaveOut = (value: unknown): unknown =>
    JSON.parse(
      JSON.stringify(value, (key, item: unknown) =>
        key === 'id' || (key === 'weightKg' && item === null) ? undefined : item,
      ),
    )

  async function legacyCode(value: unknown): Promise<string> {
    const bytes = new TextEncoder().encode(JSON.stringify(leaveOut(value)))
    const packed = await new Response(
      new Response(new Blob([bytes])).body?.pipeThrough(new CompressionStream('deflate-raw')),
    ).arrayBuffer()
    const binary = Array.from(new Uint8Array(packed), (byte) => String.fromCharCode(byte)).join('')
    return `1${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`
  }

  it('is read through the conversion', async () => {
    const blocks = [
      createOldSetsBlock({
        exercise: createOldExercise({
          ref: catalogExerciseRef('bench-press'),
          target: { metric: 'reps', value: 5, weightKg: 62.5 },
        }),
        warmup: [{ value: 8, weightKg: 40 }],
      }),
      createOldIntervalBlock({ name: 'Run' }),
    ]
    const copy = await decoded(await legacyCode({ name: 'Viejo', description: '', blocks }))

    expect(copy.name).toBe('Viejo')
    expect(copy.blocks).toHaveLength(2)
    expect(copy.blocks.every(isBlock)).toBe(true)
    expect(copy.blocks[0]?.exercises[0]?.targets[0]?.weightKg).toBe(62.5)
    expect(copy.blocks[0]?.exercises[0]?.warmup).toEqual([{ value: 8, weightKg: 40 }])
  })

  it('carries every routine of the old library', async () => {
    for (const saved of libraryAsSaved()) {
      const copy = await decoded(
        await legacyCode({
          name: saved.name,
          description: saved.description,
          blocks: saved.blocks,
        }),
      )
      expect(copy.blocks, saved.id).toHaveLength(saved.blocks.length)
    }
  })

  it('keeps the old rules: damaged when the blocks do not fit, unsupported when an exercise is gone', async () => {
    const old = createOldSetsBlock({
      exercise: createOldExercise({ ref: catalogExerciseRef('from-the-future') }),
    })
    expect(
      await decodeRoutine(await legacyCode({ name: 'N', description: '', blocks: [old] })),
    ).toEqual({ kind: 'unsupported' })
    expect(
      await decodeRoutine(
        await legacyCode({ name: 'N', description: '', blocks: [{ kind: 'sets', sets: 3 }] }),
      ),
    ).toEqual({ kind: 'damaged' })
  })
})

describe('the length of the codes', () => {
  it('fits every library routine, with weights too, in a fraction of the limit', async () => {
    const lengths: number[] = []
    for (const library of defaultRoutines) {
      const routine = createRoutineFromDefault(library, 'en')
      for (const includeWeights of [false, true]) {
        const code = await encodeRoutine(routine, { includeWeights })
        expect(code, library.id).not.toBeNull()
        lengths.push(code?.length ?? 0)
      }
    }

    expect(Math.max(...lengths)).toBeLessThan(2_000)
  })
})
