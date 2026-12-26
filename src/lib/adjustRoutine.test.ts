import { exerciseCatalogById } from '@/data/exercises'
// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { equipmentPresets } from '@/data/planTemplates'
import { adjustRoutine, type AdjustDirection, dumbbellHints } from './adjustRoutine'
import {
  blockExercises,
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
  routineEstimatedSeconds,
} from './blocks'
import type { GeneratorOptions } from './planGenerator'
import { weeklyMuscleVolume } from './planVolume'
import { catalogExerciseRef, createExercise, type RoutineBlock } from './routines'
import { MAX_SETS_PER_MUSCLE } from './sessionFit'
import { isRoutineBlock } from './validators'

const directions: AdjustDirection[] = ['shorter', 'longer', 'easier', 'harder']

const options: GeneratorOptions = {
  goal: 'fitness',
  sport: null,
  experience: 'intermediate',
  weekdays: [1],
  sessionMinutes: 45,
  equipment: equipmentPresets['full-gym'],
  easeOn: [],
}

const exercise = (id: string, value = 10, weightKg: number | null = null) =>
  createExercise({
    ref: catalogExerciseRef(id),
    target: { metric: 'reps', value, weightKg },
  })

const sets = (id: string, count = 3, value = 10, weightKg: number | null = null) =>
  createSetsBlock({ exercise: exercise(id, value, weightKg), sets: count, restSeconds: 90 })

const cardio = (seconds: number) =>
  createSetsBlock({
    exercise: createExercise({
      ref: catalogExerciseRef('running'),
      target: { metric: 'time', value: seconds, weightKg: null },
    }),
    sets: 1,
  })

const ids = (blocks: RoutineBlock[]) =>
  blocks.flatMap((block) =>
    blockExercises(block).map(({ ref }) => (ref.source === 'catalog' ? ref.catalogId : ref.name)),
  )

const isUnit = (block: RoutineBlock) => !['sets', 'circuit'].includes(block.kind)

const weights = (blocks: RoutineBlock[]) =>
  new Map(
    blocks
      .flatMap(blockExercises)
      .map(({ ref, target }) => [JSON.stringify(ref), target.weightKg] as const),
  )

/** What holds after any press: valid blocks, limits, weights and unit blocks. */
function check(before: RoutineBlock[], after: RoutineBlock[]) {
  expect(after.every(isRoutineBlock)).toBe(true)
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
    expect(now && blockExercises(now)).toEqual(blockExercises(block))
  }
  for (const block of after) {
    const old = before.find(({ id }) => id === block.id)
    // A swap may bring in an exercise that takes no warm-up, as anywhere else.
    if (old?.kind === 'sets' && block.kind === 'sets' && ids([old])[0] === ids([block])[0]) {
      expect(block.warmup.length).toBe(old.warmup.length)
      if (block.sets < old.sets) {
        expect(block.sets).toBeGreaterThanOrEqual(2)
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
        const moved =
          routineEstimatedSeconds({ blocks: result.blocks }) - routineEstimatedSeconds({ blocks })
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
    expect(blocks.every((block) => block.sets >= 2)).toBe(true)
  })

  it('leaves the warm-up at the start alone', () => {
    const warmup = createCircuitBlock({
      exercises: [exercise('arm-circles'), exercise('cat-cow')],
      rounds: 2,
    })
    const blocks = [warmup, sets('back-squat', 5), sets('bench-press', 5), sets('barbell-row', 5)]

    expect(adjustRoutine(blocks, 'shorter', options)?.blocks[0]).toBe(warmup)
    expect(adjustRoutine(blocks, 'longer', options)?.blocks[0]).toBe(warmup)
  })

  it('takes easy cardio down in steps of five minutes', () => {
    const result = adjustRoutine([cardio(1800)], 'shorter', options)

    expect(result?.blocks[0]).toMatchObject({ exercise: { target: { value: 1200 } } })
  })
})

describe('longer', () => {
  it('adds sets up to four, three for beginners', () => {
    const blocks = [sets('back-squat', 3), sets('bench-press', 3), sets('barbell-row', 3)]
    const grown = adjustRoutine(blocks, 'longer', null)?.blocks

    expect(grown?.map((block) => (block.kind === 'sets' ? block.sets : 0))).toEqual([4, 4, 4])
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
  const only = (block: RoutineBlock, direction: AdjustDirection) => {
    const result = adjustRoutine([block], direction, options)
    return { change: result?.changes[0], block: result?.blocks[0] }
  }

  it('gives a set, then two reps, then a harder variation', () => {
    expect(only(sets('bench-press', 3, 10, 60), 'harder').change).toMatchObject({
      type: 'sets',
      delta: 1,
    })
    expect(only(sets('bench-press', 4, 10, 60), 'harder').block).toMatchObject({
      sets: 4,
      exercise: { target: { value: 12, weightKg: 60 } },
    })
    const swapped = only(sets('push-up', 4, 15), 'harder')
    expect(swapped.change).toMatchObject({ type: 'swap' })
    expect(swapped.block).toMatchObject({ exercise: { target: { value: 8 } } })
  })

  it('keeps to the level of the answers, and to no advanced lifts without any', () => {
    for (const [preferences, highest, most] of [
      [{ ...options, experience: 'beginner' as const }, 1, 3],
      [null, 2, 4],
    ] as const) {
      let blocks = [sets('push-up'), sets('dumbbell-floor-press')]
      for (let next = adjustRoutine(blocks, 'harder', preferences); next;) {
        blocks = next.blocks as typeof blocks
        next = adjustRoutine(blocks, 'harder', preferences)
      }
      for (const block of blocks) {
        expect(block.kind === 'sets' && block.sets).toBeLessThanOrEqual(most)
        const [id = ''] = ids([block])
        expect(exerciseCatalogById.get(id)?.level).toBeLessThanOrEqual(highest)
      }
    }
  })

  it('takes a set, then reps, never below two sets or five reps', () => {
    expect(only(sets('bench-press', 3), 'easier').block).toMatchObject({ sets: 2 })
    expect(only(sets('bench-press', 2, 8), 'easier').block).toMatchObject({
      sets: 2,
      exercise: { target: { value: 6 } },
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
      expect(result?.blocks.map((block) => block.kind === 'sets' && block.sets)).toEqual([
        count,
        count,
        3,
        3,
      ])
    }
  })

  it('changes a hold by about a fifth', () => {
    const hold = createSetsBlock({
      exercise: createExercise({
        ref: catalogExerciseRef('side-plank'),
        target: { metric: 'time', value: 30, weightKg: null },
      }),
      sets: 4,
    })

    expect(only(hold, 'harder').change).toMatchObject({ type: 'amount', from: 30, to: 35 })
  })

  it('never swaps a renamed or custom exercise', () => {
    const renamed = sets('push-up', 4, 15)
    renamed.exercise.ref = catalogExerciseRef('push-up', 'My push-up')
    const custom = createSetsBlock({
      exercise: createExercise({ ref: { source: 'custom', name: 'Sled', description: '' } }),
      sets: 4,
    })
    custom.exercise.target.value = 15

    expect(adjustRoutine([renamed, custom], 'harder', options)).toBeNull()
  })

  it.each([
    ['emom', createEmomBlock({ exercises: [exercise('burpee')], rounds: 10 })],
    ['amrap', createAmrapBlock({ exercises: [exercise('burpee')], durationSeconds: 600 })],
    ['ladder', createLadderBlock({ exercises: [exercise('burpee')], scheme: [21, 15, 9, 3] })],
    ['forTime', createForTimeBlock({ exercises: [exercise('burpee')], rounds: 3 })],
    ['interval', createIntervalBlock({ rounds: 8 })],
  ])('changes only the rounds or time of an %s block', (_, block) => {
    for (const direction of ['easier', 'harder'] as const) {
      const after = only(block, direction).block

      expect(after).not.toEqual(block)
      expect(after && blockExercises(after)).toEqual(blockExercises(block))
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
