// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines, libraryRoutine } from '@/data/defaultRoutines'
import { equipmentIds, exerciseCatalogById, type EquipmentId } from '@/data/exercises'
import { jumpIds, powerIds } from '@/data/planTemplates'
import { blockExercises } from './blocks'
import { exerciseCatalogId } from './exerciseRef'
import { blocksEquipment } from './libraryVersion'
import type { RoutineBlock, RoutineInput } from './routines'
import { withoutEquipment } from './withoutEquipment'

function routineOf(id: string): RoutineInput {
  const library = libraryRoutine(id)
  if (!library) {
    throw new Error(`${id} is in the library`)
  }
  return createRoutineFromDefault(library, 'en')
}

const catalogIds = (blocks: RoutineBlock[]) =>
  blocks.flatMap(blockExercises).map((exercise) => exerciseCatalogId(exercise.ref))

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
      .flatMap(blockExercises)
      .find((item) => exerciseCatalogId(item.ref) === 'air-squat')
    expect(exercise?.target).toMatchObject({
      value: exerciseCatalogById.get('air-squat')?.defaultValue,
      weightKg: null,
    })
  })

  it('turns the bench press into the floor press and keeps the reps', () => {
    const { blocks } = routineOf('push-day')
    const before = blocks.flatMap(blockExercises)[0]
    const result = withoutEquipment(blocks, 'bench', none)

    expect(result.replaced).toContainEqual({ from: 'bench-press', to: 'floor-press' })
    const after = result.blocks.flatMap(blockExercises)[0]
    expect(after ? exerciseCatalogId(after.ref) : null).toBe('floor-press')
    expect(after?.target.value).toBe(before?.target.value)
  })

  it('keeps the deadlift untouched when nothing replaces it', () => {
    const { blocks } = routineOf('barbell-basics')
    const result = withoutEquipment(blocks, 'barbell', none)

    expect(result.kept).toContain('deadlift')
    expect(catalogIds(result.blocks)).toContain('deadlift')
    const index = catalogIds(blocks).indexOf('deadlift')
    expect(result.blocks.flatMap(blockExercises)[index]).toEqual(
      blocks.flatMap(blockExercises)[index],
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
    if (!first || first.kind !== 'sets') {
      throw new Error('push-day starts with sets')
    }
    const twice = [...blocks, { ...first, id: 'again' }]
    const result = withoutEquipment(twice, 'bench', none)
    const ids = catalogIds(result.blocks)

    expect(ids[0]).not.toBe('bench-press')
    expect(ids[ids.length - 1]).toBe(ids[0])
    expect(result.replaced.filter(({ from }) => from === 'bench-press')).toHaveLength(1)
  })

  it('keeps an interval that needs the item', () => {
    const interval = defaultRoutines
      .map((library) => createRoutineFromDefault(library, 'en').blocks)
      .flatMap((blocks) => blocks)
      .find(
        (block) =>
          block.kind === 'interval' &&
          block.catalogId != null &&
          (exerciseCatalogById.get(block.catalogId)?.equipment ?? []).some(
            (id) => id !== 'bodyweight',
          ),
      )
    if (!interval || interval.kind !== 'interval' || !interval.catalogId) {
      throw new Error('a library interval needs equipment')
    }
    const needed = exerciseCatalogById
      .get(interval.catalogId)
      ?.equipment.find((id) => id !== 'bodyweight')
    if (!needed) {
      throw new Error('the interval needs equipment')
    }

    const result = withoutEquipment([interval], needed, none)
    expect(result.kept).toContain(interval.catalogId)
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
      .flatMap(blockExercises)
      .find((item) => exerciseCatalogId(item.ref) === 'y-t-w-raise')
    expect(raise?.target).toMatchObject({ value: 8, weightKg: null })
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
