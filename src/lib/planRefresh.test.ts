import { describe, expect, it } from 'vitest'
import { alternativeExercises, equipmentIds, exerciseCatalogById } from '@/data/exercises'
import { createBlock, createExercise, createFormat } from './blockHelpers'
import { catalogExercise } from './exerciseRef'
import type { GeneratorOptions } from './planGenerator'
import { refreshSwaps } from './planRefresh'
import { catalogExerciseRef, customExerciseRef } from './routines'

const options: GeneratorOptions = {
  goal: 'strength',
  sport: null,
  experience: 'intermediate',
  weekdays: [1, 3],
  sessionMinutes: 60,
  equipment: [...equipmentIds],
  easeOn: [],
}

function routineOf(catalogIds: string[], id = catalogIds.join()) {
  return {
    id,
    blocks: catalogIds.map((id) =>
      createBlock(createFormat('untilDone'), {
        exercises: [createExercise({ ref: catalogExerciseRef(id) })],
      }),
    ),
  }
}

const routines = [
  routineOf(['back-squat', 'bench-press', 'barbell-row']),
  routineOf(['deadlift', 'overhead-press']),
]

describe('refreshSwaps', () => {
  it('is deterministic and gives other results for other seeds', () => {
    expect(refreshSwaps(routines, options, 1, [])).toEqual(refreshSwaps(routines, options, 1, []))
    const seen = new Set(
      [1, 2, 3, 4, 5, 6].map((seed) => JSON.stringify(refreshSwaps(routines, options, seed, []))),
    )
    expect(seen.size).toBeGreaterThan(1)
  })

  it('swaps for fitting alternatives that are new to the plan and never repeat', () => {
    const swaps = refreshSwaps(routines, options, 7, [])
    const chosen = swaps.flat().map((swap) => swap.exerciseId)
    const current = new Set(
      routines.flatMap((routine) =>
        routine.blocks.flatMap((block) => {
          const entry = block.exercises[0] ? catalogExercise(block.exercises[0].ref) : undefined
          return entry ? [entry.id] : []
        }),
      ),
    )

    expect(chosen.length).toBeGreaterThan(0)
    expect(new Set(chosen).size).toBe(chosen.length)
    expect(chosen.every((id) => !current.has(id))).toBe(true)

    swaps.forEach((list, index) => {
      for (const swap of list) {
        const block = routines[index]?.blocks[swap.blockIndex]
        const entry = block?.exercises[0] ? catalogExercise(block.exercises[0].ref) : undefined
        expect(entry ? alternativeExercises(entry).map((a) => a.id) : []).toContain(swap.exerciseId)
      }
    })
  })

  it('only picks exercises that fit the equipment', () => {
    const bare = { ...options, equipment: [] }
    for (const swap of refreshSwaps(routines, bare, 3, []).flat()) {
      expect(
        exerciseCatalogById.get(swap.exerciseId)?.equipment.every((item) => item === 'bodyweight'),
      ).toBe(true)
    }
  })

  it('keeping an exercise changes only that one', () => {
    const all = refreshSwaps(routines, options, 11, [])
    const first = routines[0]?.blocks[0]
    const keptId = first?.exercises[0] ? `${routines[0]?.id}:${first.exercises[0].id}` : ''
    const without = refreshSwaps(routines, options, 11, [keptId])

    expect(all[0]?.some((swap) => swap.blockIndex === 0)).toBe(true)
    expect(without[0]?.some((swap) => swap.blockIndex === 0)).toBe(false)
    expect(without[0]?.filter((swap) => swap.blockIndex !== 0)).toEqual(
      all[0]?.filter((swap) => swap.blockIndex !== 0),
    )
    expect(without[1]).toEqual(all[1])
  })

  it('leaves custom exercises and routines with no candidate alone', () => {
    const custom = {
      id: 'custom',
      blocks: [
        createBlock(createFormat('untilDone'), {
          exercises: [createExercise({ ref: customExerciseRef('Odd') })],
        }),
      ],
    }
    expect(refreshSwaps([custom], options, 1, [])).toEqual([[]])
    expect(refreshSwaps([{ id: 'empty', blocks: [] }], options, 1, [])).toEqual([[]])
  })

  it('keeps the metric, so the reps or seconds of the plan stay', () => {
    const week = [routineOf(['plank', 'back-squat', 'push-up', 'bent-knee-side-plank'])]
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const swap of refreshSwaps(week, options, seed, []).flat()) {
        const block = week[0]?.blocks[swap.blockIndex]
        expect(exerciseCatalogById.get(swap.exerciseId)?.metric).toBe(
          block?.exercises[0]?.targets[0]?.metric ?? null,
        )
      }
    }
  })

  it('keeps an exercise only in its own routine, not in a copy with the same ids', () => {
    const first = routineOf(['back-squat'], 'a')
    const week = [first, { ...first, id: 'b' }]
    const block = first.blocks[0]
    const id = block?.exercises[0]?.id ?? ''
    const [kept, copy] = refreshSwaps(week, options, 1, [`a:${id}`])
    expect(kept).toEqual([])
    expect(copy).toHaveLength(1)
  })

  it('stays with the same kind of equipment when it can, and changes it when it cannot', () => {
    const week = [routineOf(['leg-press', 'seated-machine-row', 'machine-chest-press'])]
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const [legs, row, chest] = refreshSwaps(week, options, seed, [])[0] ?? []
      expect(legs?.exerciseId).toBe('hack-squat')
      expect(row?.exerciseId).toBe('seated-cable-row')
      expect(chest).toBeDefined()
    }
  })

  it('looks past the equipment when the answers rule the similar ones out', () => {
    const week = [routineOf(['leg-press'])]
    const home = { ...options, equipment: options.equipment.filter((id) => id !== 'machine') }
    const [swap] = refreshSwaps(week, home, 1, [])[0] ?? []
    expect(swap).toBeDefined()
    expect(swap?.exerciseId).not.toBe('hack-squat')
  })
})
