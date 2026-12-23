// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createRoutineFromDefault,
  defaultRoutineCategoryIds,
  defaultRoutines,
  routineLevelIds,
} from './defaultRoutines'
import { exerciseName } from '@/lib/exerciseRef'
import { equipmentIds, sportIds } from './exercises'

describe('default routines library', () => {
  it('cover every block format', () => {
    const kinds = new Set(
      defaultRoutines.flatMap((routine) => routine.blocks.map((block) => block.kind)),
    )

    expect(kinds).toEqual(
      new Set(['sets', 'circuit', 'interval', 'amrap', 'emom', 'ladder', 'forTime']),
    )
  })

  it('uses known categories', () => {
    for (const routine of defaultRoutines) {
      expect(defaultRoutineCategoryIds).toContain(routine.category)
    }
  })

  it('tags every routine with known levels, sports and equipment', () => {
    for (const routine of defaultRoutines) {
      expect(routine.levels.length).toBeGreaterThan(0)
      expect(routine.sports.length).toBeGreaterThan(0)
      expect(routine.equipment.length).toBeGreaterThan(0)

      for (const level of routine.levels) {
        expect(routineLevelIds).toContain(level)
      }
      for (const sport of routine.sports) {
        expect(sportIds).toContain(sport)
      }
      for (const equipment of routine.equipment) {
        expect(equipmentIds).toContain(equipment)
      }
    }
  })

  it('materialize into routines with unique block ids', () => {
    for (const routine of defaultRoutines) {
      const materialized = createRoutineFromDefault(routine, 'en')
      const ids = materialized.blocks.map((block) => block.id)

      expect(materialized.name.trim()).not.toBe('')
      expect(materialized.blocks).toHaveLength(routine.blocks.length)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('models a timed circuit', () => {
    const superset = defaultRoutines.find((routine) => routine.id === 'three-minute-superset')
    expect(superset).toBeDefined()
    if (!superset) {
      return
    }

    const materialized = createRoutineFromDefault(superset, 'en')
    const block = materialized.blocks[0]
    expect(block).toBeDefined()
    if (!block) {
      return
    }

    expect(block.kind === 'circuit' ? block.roundDurationSeconds : null).toBe(180)
    expect(block.kind === 'circuit' ? block.rounds : null).toBe(3)
  })

  it('localizes routine and exercise names', () => {
    const pushDay = defaultRoutines.find((routine) => routine.id === 'push-day')
    expect(pushDay).toBeDefined()
    if (!pushDay) {
      return
    }

    const materialized = createRoutineFromDefault(pushDay, 'es')
    const firstBlock = materialized.blocks[0]
    expect(firstBlock).toBeDefined()
    if (!firstBlock) {
      return
    }

    expect(materialized.name).toBe('Día de empuje')
    expect(firstBlock.kind === 'sets' ? exerciseName(firstBlock.exercise.ref, 'es') : null).toBe(
      'Press de banca',
    )
  })
})
