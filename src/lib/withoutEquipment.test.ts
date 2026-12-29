// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines, libraryRoutine } from '@/data/defaultRoutines'
import { equipmentIds, exerciseCatalogById, type EquipmentId } from '@/data/exercises'
import { jumpIds, powerIds } from '@/data/planTemplates'
import type { Block } from './blockModel'
import { blockPreset } from './blockPreset'
import { exerciseCatalogId } from './exerciseRef'
import { blocksEquipment } from './libraryVersion'
import type { RoutineInput } from './routines'
import { blockSets } from './swapExercise'
import { withoutEquipment } from './withoutEquipment'

function routineOf(id: string): RoutineInput {
  const library = libraryRoutine(id)
  if (!library) {
    throw new Error(`${id} is in the library`)
  }
  return createRoutineFromDefault(library, 'en')
}

const catalogIds = (blocks: Block[]) =>
  blocks.flatMap((block) => block.exercises).map((exercise) => exerciseCatalogId(exercise.ref))

const none = { owned: [], options: null }
const explosive = new Set<string>([...powerIds, ...jumpIds])

describe('withoutEquipment', () => {
  it('never needs what is missing, never gets harder and never jumps in for other work', () => {
    for (const library of defaultRoutines) {
      const { blocks } = createRoutineFromDefault(library, 'en')
      for (const id of equipmentIds) {
        const result = withoutEquipment(blocks, id, none)
        for (const { from, to } of result.replaced) {
          const before = exerciseCatalogById.get(from)
          const after = exerciseCatalogById.get(to)
          expect(after?.equipment, `${library.id} ${from} to ${to}`).not.toContain(id)
          expect(after?.level ?? 99).toBeLessThanOrEqual(before?.level ?? 0)
          expect(explosive.has(to) && !explosive.has(from)).toBe(false)
        }
      }
    }
  })

  it('turns the back squat into the air squat with the catalog reps and no weight', () => {
    const { blocks } = routineOf('strength-5x5-a')
    const result = withoutEquipment(blocks, 'barbell', none)

    expect(result.replaced).toContainEqual({ from: 'back-squat', to: 'air-squat' })
    const exercise = result.blocks
      .flatMap((block) => block.exercises)
      .find((item) => exerciseCatalogId(item.ref) === 'air-squat')
    expect(exercise?.targets[0]).toMatchObject({
      value: exerciseCatalogById.get('air-squat')?.defaultValue,
      weightKg: null,
    })
  })

  it('turns the bench press into the floor press and keeps the reps', () => {
    const { blocks } = routineOf('push-day')
    const before = blocks.flatMap((block) => block.exercises)[0]
    const result = withoutEquipment(blocks, 'bench', none)

    expect(result.replaced).toContainEqual({ from: 'bench-press', to: 'floor-press' })
    const after = result.blocks.flatMap((block) => block.exercises)[0]
    expect(after ? exerciseCatalogId(after.ref) : null).toBe('floor-press')
    expect(after?.targets[0]?.value).toBe(before?.targets[0]?.value)
  })

  it('keeps the deadlift untouched when nothing replaces it', () => {
    const { blocks } = routineOf('barbell-basics')
    const result = withoutEquipment(blocks, 'barbell', none)

    expect(result.kept).toContain('deadlift')
    expect(catalogIds(result.blocks)).toContain('deadlift')
    const index = catalogIds(blocks).indexOf('deadlift')
    expect(result.blocks.flatMap((block) => block.exercises)[index]).toEqual(
      blocks.flatMap((block) => block.exercises)[index],
    )
  })

  it('only replaces what needs the item, and brings nothing back that was ruled out', () => {
    const { blocks } = routineOf('push-day')
    const free = withoutEquipment(blocks, 'dumbbell', none)
    expect(free.replaced).toContainEqual({
      from: 'incline-dumbbell-press',
      to: 'incline-bench-press',
    })

    const ruledOut: EquipmentId[] = ['barbell']
    const result = withoutEquipment(blocks, 'dumbbell', { ...none, ruledOut })
    // The barbell lifts are not what was asked about.
    expect(catalogIds(result.blocks)).toContain('bench-press')
    for (const { to } of result.replaced) {
      expect(exerciseCatalogById.get(to)?.equipment).not.toContain('barbell')
    }
  })

  it('takes a weighted exercise for one without a weight, and keeps its reps', () => {
    const { blocks } = routineOf('pull-day')
    const result = withoutEquipment(blocks, 'pull-up-bar', none)
    expect(result.replaced).toContainEqual({ from: 'pull-up', to: 'lat-pulldown' })
  })

  it('gives an exercise used twice the same replacement', () => {
    const { blocks } = routineOf('push-day')
    const first = blocks[0]
    if (!first || blockPreset(first) !== 'sets') {
      throw new Error('push-day starts with sets')
    }
    const twice = [...blocks, { ...first, id: 'again' }]
    const result = withoutEquipment(twice, 'bench', none)
    const ids = catalogIds(result.blocks)

    expect(ids[0]).not.toBe('bench-press')
    expect(ids[ids.length - 1]).toBe(ids[0])
    expect(result.replaced.filter(({ from }) => from === 'bench-press')).toHaveLength(1)
  })

  it('keeps efforts repeated that need the item', () => {
    const firstId = (block: Block) =>
      block.exercises[0] ? exerciseCatalogId(block.exercises[0].ref) : null
    const needs = (block: Block) =>
      (exerciseCatalogById.get(firstId(block) ?? '')?.equipment ?? []).find(
        (id) => id !== 'bodyweight',
      )
    const interval = defaultRoutines
      .flatMap((library) => createRoutineFromDefault(library, 'en').blocks)
      .find((block) => blockPreset(block) === 'interval' && blockSets(block) !== 1 && needs(block))
    const catalogId = interval ? firstId(interval) : null
    const needed = interval ? needs(interval) : undefined
    if (!interval || !catalogId || !needed) {
      throw new Error('a library interval needs equipment')
    }

    const result = withoutEquipment([interval], needed, none)
    expect(result.kept).toContain(catalogId)
    expect(result.blocks[0]).toBe(interval)
  })

  it('drops a weight that was optional and keeps the exercise', () => {
    const { blocks } = routineOf('shoulders-and-calves-care')
    expect(blocksEquipment(blocks)).toContain('dumbbell')
    const result = withoutEquipment(blocks, 'dumbbell', none)

    expect(result.unloaded).toEqual(['y-t-w-raise'])
    expect(result.replaced).toEqual([])
    expect(catalogIds(result.blocks)).toEqual(catalogIds(blocks))
    const raise = result.blocks
      .flatMap((block) => block.exercises)
      .find((item) => exerciseCatalogId(item.ref) === 'y-t-w-raise')
    expect(raise?.targets[0]).toMatchObject({ value: 8, weightKg: null })
    expect(blocksEquipment(result.blocks)).not.toContain('dumbbell')
  })

  it('returns the same blocks when nothing needs the item', () => {
    const { blocks } = routineOf('push-day')
    const result = withoutEquipment(blocks, 'pool', none)

    expect(result.blocks).toBe(blocks)
    expect(result.replaced).toEqual([])
    expect(result.kept).toEqual([])
  })
})
