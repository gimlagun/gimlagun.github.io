import { exerciseCatalogById } from '@/data/exercises'
// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { equipmentPresets } from '@/data/planTemplates'
import { adjustRoutine, type AdjustDirection, dumbbellHints } from './adjustRoutine'
import type { Block, Format } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { blockPreset } from './blockPreset'
import { isBlock } from './blockValidation'
import type { GeneratorOptions } from './planGenerator'
import { weeklyMuscleVolume } from './planVolume'
import { catalogExerciseRef } from './routines'
import { MAX_SETS_PER_MUSCLE } from './sessionFit'
import { blockSets } from './swapExercise'
import { routineEstimate } from './timeEstimate'

const directions: AdjustDirection[] = ['shorter', 'longer', 'easier', 'harder']

const options: GeneratorOptions = {
  goal: 'fitness',
  sport: null,
  experience: 'intermediate',
  timesPerWeek: 1,
  sessionMinutes: 45,
  equipment: equipmentPresets['full-gym'],
  easeOn: [],
}

const exercise = (id: string, value = 10, weightKg: number | null = null) =>
  createExercise({
    ref: catalogExerciseRef(id),
    targets: [createTarget({ metric: 'reps', value, weightKg })],
  })

const untilDone = (rounds: number, restBetweenRounds = 90): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds,
})

const sets = (id: string, count = 3, value = 10, weightKg: number | null = null) =>
  createBlock(untilDone(count), { exercises: [exercise(id, value, weightKg)] })

/** One bout of easy cardio on the clock. */
const cardio = (seconds: number) =>
  createBlock(
    { kind: 'timed', rounds: 1, workSeconds: seconds, restSeconds: 0, restBetweenRounds: null },
    {
      exercises: [
        createExercise({
          ref: catalogExerciseRef('running'),
          targets: [createTarget({ metric: 'time', value: null })],
        }),
      ],
    },
  )

const ids = (blocks: Block[]) =>
  blocks.flatMap((block) =>
    block.exercises.map(({ ref }) => (ref.source === 'catalog' ? ref.catalogId : ref.name)),
  )

/** The blocks that change their rounds or their time, never their exercises. */
const isUnit = (block: Block) =>
  ['amrap', 'emom', 'ladder', 'forTime'].includes(blockPreset(block)) ||
  (blockPreset(block) === 'interval' && blockSets(block) !== 1)

const weights = (blocks: Block[]) =>
  new Map(
    blocks
      .flatMap((block) => block.exercises)
      .map(({ ref, targets }) => [JSON.stringify(ref), targets[0]?.weightKg] as const),
  )

/** What holds after any press: valid blocks, limits, weights and unit blocks. */
function check(before: Block[], after: Block[]) {
  expect(after.every(isBlock)).toBe(true)
  expect(after.length).toBeGreaterThan(0)

  const volume = new Map(
    weeklyMuscleVolume([{ blocks: before }]).map(({ muscle, sets }) => [muscle, sets]),
  )
  for (const { muscle, sets } of weeklyMuscleVolume([{ blocks: after }])) {
    // Never past the limit by growing; a swap moves volume between muscles.
    const swapped = ids(before).join() !== ids(after).join()
    if (!swapped) {
      expect(sets).toBeLessThanOrEqual(Math.max(MAX_SETS_PER_MUSCLE, volume.get(muscle) ?? 0))
    }
  }

  const kept = weights(after)
  for (const [ref, weight] of weights(before)) {
    if (kept.has(ref)) {
      expect(kept.get(ref)).toBe(weight)
    }
  }

  for (const block of before.filter(isUnit)) {
    const now = after.find(({ id }) => id === block.id)
    // The exercises stay; a ladder moves its amounts, which are its rounds.
    expect(now?.exercises.map(({ id, ref }) => [id, ref])).toEqual(
      block.exercises.map(({ id, ref }) => [id, ref]),
    )
  }
  for (const block of after) {
    const old = before.find(({ id }) => id === block.id)
    // A swap may bring in an exercise that takes no warm-up, as anywhere else.
    if (
      old &&
      blockPreset(old) === 'sets' &&
      blockPreset(block) === 'sets' &&
      ids([old])[0] === ids([block])[0]
    ) {
      expect(block.exercises[0]?.warmup.length).toBe(old.exercises[0]?.warmup.length)
      if ((blockSets(block) ?? 0) < (blockSets(old) ?? 0)) {
        expect(blockSets(block)).toBeGreaterThanOrEqual(2)
      }
    }
  }
}

describe('adjustRoutine over the library', () => {
  it.each(directions)('keeps every routine valid going %s', (direction) => {
    for (const library of defaultRoutines) {
      const { blocks } = createRoutineFromDefault(library, 'en')
      for (const preferences of [options, null]) {
        const snapshot = structuredClone(blocks)
        const result = adjustRoutine(blocks, direction, preferences)
        expect(blocks).toEqual(snapshot)
        if (!result) {
          continue
        }
        check(blocks, result.blocks)
        expect(result.changes.length).toBeGreaterThan(0)
        const moved = routineEstimate(result.blocks) - routineEstimate(blocks)
        if (direction === 'shorter') {
          expect(moved, library.id).toBeLessThanOrEqual(-180)
        }
        if (direction === 'longer') {
          expect(moved, library.id).toBeGreaterThanOrEqual(180)
        }
      }
    }
  })

  it.each(directions)('ends in nothing more after repeated presses %s', (direction) => {
    for (const library of defaultRoutines) {
      let blocks = createRoutineFromDefault(library, 'en').blocks
      let presses = 0
      for (; presses < 150; presses += 1) {
        const result = adjustRoutine(blocks, direction, options)
        if (!result) {
          break
        }
        check(blocks, result.blocks)
        blocks = result.blocks
      }
      expect(presses, library.id).toBeLessThan(150)
    }
  })
})

describe('shorter', () => {
  it('drops the last accessory before touching the lifts', () => {
    const blocks = [
      sets('back-squat', 4),
      sets('bench-press', 4),
      sets('barbell-row', 4),
      sets('lateral-raise', 4),
      sets('barbell-curl', 4),
    ]
    const result = adjustRoutine(blocks, 'shorter', options)

    expect(result?.changes[0]).toMatchObject({ type: 'removed' })
    expect(ids(result?.blocks ?? [])).not.toContain('barbell-curl')
    expect(result?.blocks[0]).toEqual(blocks[0])
  })

  it('never removes the only leg, push or pull exercise, nor goes below two sets', () => {
    let blocks = [sets('back-squat'), sets('bench-press'), sets('barbell-row')]
    for (;;) {
      const result = adjustRoutine(blocks, 'shorter', options)
      if (!result) {
        break
      }
      blocks = result.blocks as typeof blocks
    }

    expect(ids(blocks)).toEqual(['back-squat', 'bench-press', 'barbell-row'])
    expect(blocks.every((block) => (blockSets(block) ?? 0) >= 2)).toBe(true)
  })

  it('leaves the warm-up at the start alone', () => {
    const warmup = createBlock(untilDone(2), {
      exercises: [exercise('arm-circles'), exercise('cat-cow')],
    })
    const blocks = [warmup, sets('back-squat', 5), sets('bench-press', 5), sets('barbell-row', 5)]

    expect(adjustRoutine(blocks, 'shorter', options)?.blocks[0]).toBe(warmup)
    expect(adjustRoutine(blocks, 'longer', options)?.blocks[0]).toBe(warmup)
  })

  it('takes easy cardio down in steps of five minutes', () => {
    const result = adjustRoutine([cardio(1800)], 'shorter', options)

    expect(result?.blocks[0]).toMatchObject({ format: { workSeconds: 1200 } })
  })
})

describe('longer', () => {
  it('adds sets up to four, three for beginners', () => {
    const blocks = [sets('back-squat', 3), sets('bench-press', 3), sets('barbell-row', 3)]
    const grown = adjustRoutine(blocks, 'longer', null)?.blocks

    expect(grown?.map(blockSets)).toEqual([4, 4, 4])
    expect(adjustRoutine(blocks, 'longer', null)?.changes.map(({ type }) => type)).toEqual([
      'sets',
      'sets',
      'sets',
    ])
    const beginner = { ...options, experience: 'beginner' as const }
    const result = adjustRoutine(blocks, 'longer', beginner)
    // The lifts stay at three; the time comes from added work.
    expect(result?.blocks.slice(0, 3)).toEqual(blocks)
    expect(result?.changes[0]?.type).toBe('added')
  })

  it('adds an exercise once the sets are at their cap, only with preferences', () => {
    const blocks = [sets('back-squat', 4), sets('bench-press', 4), sets('barbell-row', 4)]

    expect(adjustRoutine(blocks, 'longer', null)).toBeNull()
    expect(adjustRoutine(blocks, 'longer', options)?.changes[0]?.type).toBe('added')
  })
})

describe('harder and easier', () => {
  const only = (block: Block, direction: AdjustDirection) => {
    const result = adjustRoutine([block], direction, options)
    return { change: result?.changes[0], block: result?.blocks[0] }
  }

  it('gives a set, then two reps, then a harder variation', () => {
    expect(only(sets('bench-press', 3, 10, 60), 'harder').change).toMatchObject({
      type: 'sets',
      delta: 1,
    })
    expect(only(sets('bench-press', 4, 10, 60), 'harder').block).toMatchObject({
      format: { rounds: 4 },
      exercises: [{ targets: [{ value: 12, weightKg: 60 }] }],
    })
    const swapped = only(sets('push-up', 4, 15), 'harder')
    expect(swapped.change).toMatchObject({ type: 'swap' })
    expect(swapped.block).toMatchObject({ exercises: [{ targets: [{ value: 8 }] }] })
  })

  describe('in a family of variants', () => {
    const swappedTo = (
      id: string,
      direction: AdjustDirection,
      preferences: GeneratorOptions | null = options,
      others: Block[] = [],
    ) => {
      const block = direction === 'harder' ? sets(id, 4, 15) : sets(id, 2, 5)
      const result = adjustRoutine([block, ...others], direction, preferences)
      return ids(result?.blocks.slice(0, 1) ?? [])[0] ?? null
    }
    const advanced = {
      ...options,
      experience: 'advanced' as const,
      equipment: [...equipmentPresets['full-gym'], 'door' as const],
    }
    const none = { ...options, equipment: equipmentPresets.none }

    it('goes one step at a time, both ways', () => {
      expect(swappedTo('wall-push-up', 'harder')).toBe('incline-push-up')
      expect(swappedTo('incline-push-up', 'harder')).toBe('knee-push-up')
      expect(swappedTo('knee-push-up', 'harder')).toBe('push-up')
      expect(swappedTo('push-up', 'harder')).toBe('diamond-push-up')
      expect(swappedTo('diamond-push-up', 'harder', advanced)).toBe('archer-push-up')

      expect(swappedTo('archer-push-up', 'easier', advanced)).toBe('diamond-push-up')
      expect(swappedTo('decline-push-up', 'easier')).toBe('push-up')
      expect(swappedTo('push-up', 'easier')).toBe('knee-push-up')
      expect(swappedTo('knee-push-up', 'easier')).toBe('incline-push-up')
      expect(swappedTo('incline-push-up', 'easier')).toBe('wall-push-up')
      expect(swappedTo('wall-push-up', 'easier')).toBeNull()
    })

    it('orders the other families too', () => {
      const orders = [
        ['band-assisted-pull-up', 'negative-pull-up', 'pull-up', 'archer-pull-up'],
        ['door-row', 'table-row', 'straight-leg-table-row'],
        ['split-squat', 'bulgarian-split-squat', 'shrimp-squat'],
        ['glute-bridge', 'single-leg-glute-bridge'],
        ['pike-push-up', 'raised-pike-push-up', 'handstand-push-up'],
      ]
      for (const order of orders) {
        order.slice(1).forEach((id, index) => {
          expect(swappedTo(order[index] ?? '', 'harder', advanced)).toBe(id)
          expect(swappedTo(id, 'easier', advanced)).toBe(order[index])
        })
      }
    })

    it('passes over a step without its equipment, on the way up only at the same level', () => {
      expect(swappedTo('knee-push-up', 'easier', none)).toBe('wall-push-up')
      expect(swappedTo('knee-push-up', 'easier', null)).toBe('wall-push-up')
      expect(swappedTo('wall-push-up', 'harder', none)).toBe('knee-push-up')
      // Without a bench there is no Bulgarian split squat, and a pistol squat is too far.
      const noBench = { ...advanced, equipment: equipmentPresets.none }
      expect(
        exerciseCatalogById.get(swappedTo('split-squat', 'harder', noBench) ?? '')?.level,
      ).not.toBe(3)
    })

    it('passes over a step that a sore area rules out, but not one the routine has', () => {
      const soreKnees = { ...options, easeOn: ['knees' as const] }
      expect(swappedTo('incline-push-up', 'harder', soreKnees)).toBe('push-up')
      const taken = [sets('knee-push-up', 4, 15)]
      expect(swappedTo('incline-push-up', 'harder', options, taken)).not.toBe('push-up')
    })

    it('keeps to the level and leaves out what the routine has', () => {
      expect(swappedTo('push-up', 'harder', { ...options, experience: 'beginner' })).toBeNull()
      expect(swappedTo('push-up', 'harder', options, [sets('diamond-push-up', 4, 15)])).toBe(
        'hindu-push-up',
      )
    })
  })

  it('keeps to the level of the answers, and to no advanced lifts without any', () => {
    for (const [preferences, highest, most] of [
      [{ ...options, experience: 'beginner' as const }, 1, 3],
      [null, 2, 4],
    ] as const) {
      let blocks = [sets('push-up'), sets('dumbbell-floor-press')]
      for (let next = adjustRoutine(blocks, 'harder', preferences); next;) {
        blocks = next.blocks
        next = adjustRoutine(blocks, 'harder', preferences)
      }
      for (const block of blocks) {
        expect(blockSets(block)).toBeLessThanOrEqual(most)
        const [id = ''] = ids([block])
        expect(exerciseCatalogById.get(id)?.level).toBeLessThanOrEqual(highest)
      }
    }
  })

  it('takes a set, then reps, never below two sets or five reps', () => {
    expect(only(sets('bench-press', 3), 'easier').block).toMatchObject({ format: { rounds: 2 } })
    expect(only(sets('bench-press', 2, 8), 'easier').block).toMatchObject({
      format: { rounds: 2 },
      exercises: [{ targets: [{ value: 6 }] }],
    })
    // One rep less is no step at all.
    expect(only(sets('bench-press', 2, 6), 'easier').change?.type).toBe('swap')
  })

  it('changes two exercises per press, the main lifts first, each once', () => {
    const blocks = [
      sets('back-squat'),
      sets('bench-press'),
      sets('barbell-row'),
      sets('barbell-curl'),
    ]
    for (const [direction, count] of [
      ['harder', 4],
      ['easier', 2],
    ] as const) {
      const result = adjustRoutine(blocks, direction, options)
      expect(result?.changes).toHaveLength(2)
      expect(result?.blocks.map(blockSets)).toEqual([count, count, 3, 3])
    }
  })

  it('changes a hold by about a fifth', () => {
    // On the clock, a hold is as long as the work time of the block.
    const hold = createBlock(
      { kind: 'timed', rounds: 4, workSeconds: 30, restSeconds: 60, restBetweenRounds: null },
      {
        exercises: [
          createExercise({
            ref: catalogExerciseRef('side-plank'),
            targets: [createTarget({ metric: 'time', value: null })],
          }),
        ],
      },
    )

    expect(only(hold, 'harder').change).toMatchObject({ type: 'amount', from: 30, to: 35 })
  })

  it('never swaps a renamed or custom exercise', () => {
    const renamed = sets('push-up', 4, 15)
    const [first] = renamed.exercises
    if (first) first.ref = catalogExerciseRef('push-up', 'My push-up')
    const custom = createBlock(untilDone(4), {
      exercises: [
        createExercise({
          ref: { source: 'custom', name: 'Sled', description: '' },
          targets: [createTarget({ value: 15 })],
        }),
      ],
    })

    expect(adjustRoutine([renamed, custom], 'harder', options)).toBeNull()
  })

  it.each([
    [
      'emom',
      createBlock(
        { kind: 'every', rounds: 10, seconds: 60, per: 'round', restBetweenRounds: 0 },
        { exercises: [exercise('burpee'), exercise('air-squat')] },
      ),
    ],
    ['amrap', createBlock({ kind: 'amrap', seconds: 600 }, { exercises: [exercise('burpee')] })],
    [
      'ladder',
      createBlock(
        { kind: 'forTime', rounds: 4, capSeconds: null },
        {
          exercises: [
            createExercise({
              ref: catalogExerciseRef('burpee'),
              targets: [21, 15, 9, 3].map((value) => createTarget({ value })),
            }),
          ],
        },
      ),
    ],
    [
      'forTime',
      createBlock(
        { kind: 'forTime', rounds: 3, capSeconds: null },
        { exercises: [exercise('burpee')] },
      ),
    ],
    [
      'interval',
      createBlock(
        { kind: 'timed', rounds: 8, workSeconds: 60, restSeconds: 60, restBetweenRounds: null },
        {
          exercises: [
            createExercise({
              ref: catalogExerciseRef('running'),
              targets: [createTarget({ metric: 'time', value: null })],
            }),
          ],
        },
      ),
    ],
  ])('changes only the rounds or time of an %s block', (_, block) => {
    for (const direction of ['easier', 'harder'] as const) {
      const after = only(block, direction).block

      expect(after).not.toEqual(block)
      expect(after?.exercises.map(({ ref }) => ref)).toEqual(block.exercises.map(({ ref }) => ref))
    }
  })
})

describe('dumbbellHints', () => {
  const home = { ...options, equipment: equipmentPresets.home }
  const named = (...args: Parameters<typeof dumbbellHints>) =>
    dumbbellHints(...args).map((ref) => ref.source === 'catalog' && ref.catalogId)

  it('names what has no sets, reps or harder variation left', () => {
    const maxed = [sets('cossack-squat', 4, 15), sets('push-up', 4, 15)]
    expect(named(maxed, home)).toEqual(['cossack-squat'])
    expect(named([sets('cossack-squat', 3, 15)], home)).toEqual([])
    expect(named([sets('cossack-squat', 4, 12)], home)).toEqual([])
    expect(named([sets('cossack-squat', 4, 15, 5)], home)).toEqual([])
    expect(named([sets('jump-lunge', 4, 15)], home)).toEqual([])
  })

  it('needs dumbbells: in the answers, else in the routine', () => {
    const maxed = [sets('cossack-squat', 4, 15)]

    expect(named(maxed, { ...home, equipment: equipmentPresets.none })).toEqual([])
    expect(named(maxed, null)).toEqual([])
    expect(named([...maxed, sets('goblet-squat')], null)).toEqual(['cossack-squat'])
    expect(named([...maxed, sets('goblet-squat')], null, ['dumbbell'])).toEqual([])
  })
})
