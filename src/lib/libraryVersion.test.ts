import { beforeEach, describe, expect, it } from 'vitest'
import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { blockExercises } from './blocks'
import { exerciseCatalogId } from './exerciseRef'
import { saveFormDraft } from './formDrafts'
import {
  blocksChanged,
  blocksEquipment,
  libraryVersion,
  loadLibraryDrafts,
  originalBlocks,
  saveLibraryDraft,
} from './libraryVersion'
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
    libraryId: 'push-day',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  }
}

beforeEach(() => localStorage.clear())

describe('libraryVersion', () => {
  it('is the original without a copy or a draft', () => {
    const version = libraryVersion(push, [], new Map(), 'en')

    expect(version.kind).toBe('original')
    expect(version.changed).toBe(false)
  })

  it('is the draft when there is one and no copy', () => {
    const blocks = editBlocks(createRoutineFromDefault(push, 'en').blocks, {
      blockIndex: 0,
      sets: 2,
    })
    const version = libraryVersion(push, [], new Map([['push-day', blocks]]), 'en')

    expect(version.kind).toBe('draft')
    expect(version.changed).toBe(true)
    expect(version.routine.blocks).toBe(blocks)
  })

  it('is the copy, which wins over a draft', () => {
    const copy = copyOf()
    const draft = editBlocks(copy.blocks, { blockIndex: 0, sets: 2 })
    const version = libraryVersion(push, [copy], new Map([['push-day', draft]]), 'en')

    expect(version).toMatchObject({ kind: 'saved', routine: copy, changed: false })
  })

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

  it('keeps the weights of shared exercises in the original blocks', () => {
    const edited = swapExercise(copyOf().blocks, {
      blockIndex: 1,
      exerciseIndex: 0,
      exerciseId: 'push-up',
    })
    const withWeight = edited.map((block, index) =>
      index === 0 && block.kind === 'sets'
        ? {
            ...block,
            exercise: { ...block.exercise, target: { ...block.exercise.target, weightKg: 77 } },
          }
        : block,
    )
    const fresh = originalBlocks(push, withWeight, 'en')
    const weights = Object.fromEntries(
      fresh
        .flatMap(blockExercises)
        .map((exercise) => [exerciseCatalogId(exercise.ref), exercise.target.weightKg]),
    )

    expect(weights['bench-press']).toBe(77)
    expect(weights['overhead-press']).toBe(30)
    expect(fresh.map((block) => block.id)).not.toEqual(withWeight.map((block) => block.id))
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

  it('ignores a stored draft that is not valid', () => {
    saveFormDraft('library-routine:push-day', { blocks: [{ kind: 'nothing' }] })
    saveFormDraft('library-routine:full-body-a', { blocks: 'no' })
    expect(loadLibraryDrafts().size).toBe(0)

    saveLibraryDraft('push-day', createRoutineFromDefault(push, 'en').blocks)
    expect([...loadLibraryDrafts().keys()]).toEqual(['push-day'])
  })
})
