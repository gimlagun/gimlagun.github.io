import { beforeEach, describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines, libraryRoutine } from '@/data/defaultRoutines'
import { blockExercises } from './blocks'
import { blocksChanged, blocksEquipment, followLibrary, isFromLibrary } from './libraryVersion'
import type { IntervalBlock, Routine } from './routines'
import { editBlocks, swapExercise } from './swapExercise'

const push = (() => {
  const routine = libraryRoutine('push-day')
  if (!routine) {
    throw new Error('push-day is in the library')
  }
  return routine
})()

function copyOf(blocks = createRoutineFromDefault(push, 'en').blocks): Routine {
  return {
    ...createRoutineFromDefault(push, 'en'),
    blocks,
    id: 'copy',
    libraryRoutineId: 'push-day',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
}

beforeEach(() => localStorage.clear())

describe('followLibrary', () => {
  const current = createRoutineFromDefault(push, 'en')

  it('shows the library as it is now, whatever was stored', () => {
    const old = {
      ...copyOf(editBlocks(current.blocks, { blockIndex: 0, sets: 1 }).slice(0, 1)),
      name: 'Old name',
    }
    const shown = followLibrary(old, 'en')

    expect(shown.name).toBe(current.name)
    expect(shown.id).toBe(old.id)
    expect(shown.updatedAt).toBe(old.updatedAt)
    expect(blocksChanged(shown.blocks, current.blocks)).toBe(false)
  })

  it('keeps the weights by exercise, also when the exercise has moved', () => {
    const heavier = current.blocks.map((block, index) =>
      block.kind === 'sets'
        ? {
            ...block,
            exercise: {
              ...block.exercise,
              target: { ...block.exercise.target, weightKg: index + 10 },
            },
          }
        : block,
    )
    const expected = heavier.flatMap(blockExercises).map(({ target }) => target.weightKg)
    const shown = followLibrary(copyOf([...heavier].reverse()), 'en')

    expect(shown.blocks.flatMap(blockExercises).map(({ target }) => target.weightKg)).toEqual(
      expected,
    )
  })

  it('gives the same, unique ids on every read', () => {
    const first = followLibrary(copyOf(), 'en')
    expect(followLibrary(copyOf(), 'en')).toEqual(first)

    for (const library of defaultRoutines) {
      const { blocks } = followLibrary({ ...copyOf(), libraryRoutineId: library.id }, 'en')
      const ids = blocks.flatMap((block) => [
        block.id,
        ...blockExercises(block).map(({ id }) => id),
      ])
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it("leaves alone the user's own and those the library no longer has", () => {
    for (const libraryRoutineId of [null, 'gone']) {
      const own = { ...copyOf(current.blocks.slice(0, 1)), libraryRoutineId }
      expect(followLibrary(own, 'en')).toBe(own)
      expect(isFromLibrary(own)).toBe(false)
    }
    expect(isFromLibrary(copyOf())).toBe(true)
  })
})

describe('comparing blocks', () => {
  it('ignores ids, weights and interval names, and sees swaps, sets, reps and removals', () => {
    const original = createRoutineFromDefault(push, 'en').blocks
    const heavier = original.map((block) =>
      block.kind === 'sets'
        ? {
            ...block,
            warmup: block.warmup.map((set) => ({ ...set, weightKg: 99 })),
            exercise: { ...block.exercise, target: { ...block.exercise.target, weightKg: 99 } },
          }
        : block,
    )
    expect(blocksChanged(heavier, createRoutineFromDefault(push, 'en').blocks)).toBe(false)

    const swapped = swapExercise(original, {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'push-up',
    })
    const fewerSets = editBlocks(original, { blockIndex: 0, sets: 2 })
    const moreReps = editBlocks(original, { blockIndex: 0, exerciseIndex: 0, value: 12 })
    const removed = editBlocks(original, { blockIndex: 1, exerciseIndex: 0, remove: true })
    for (const changed of [swapped, fewerSets, moreReps, removed]) {
      expect(blocksChanged(changed, original)).toBe(true)
    }

    const run: IntervalBlock = {
      id: 'a',
      kind: 'interval',
      name: 'Run',
      rounds: 2,
      restSeconds: 30,
      work: { metric: 'time', value: 60 },
    }
    expect(blocksChanged([run], [{ ...run, id: 'b', name: 'Correr' }])).toBe(false)
  })

  it('lists the equipment the exercises need, in catalog order and without repeats', () => {
    const blocks = createRoutineFromDefault(push, 'en').blocks
    expect(blocksEquipment(blocks)).toEqual(expect.arrayContaining(['barbell', 'bench']))

    const bodyweight = swapExercise(blocks, {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'push-up',
    })
    const needed = blocksEquipment(bodyweight)
    expect(new Set(needed).size).toBe(needed.length)
    expect(needed).toContain('bodyweight')
    expect(blocksEquipment([])).toEqual([])
  })
})
