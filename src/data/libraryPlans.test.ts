// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { libraryRoutine } from './defaultRoutines'
import {
  libraryPlanEquipment,
  libraryPlanGroup,
  libraryPlanGroupIds,
  libraryPlanLongestMinutes,
  libraryPlanRoutines,
  libraryPlanSports,
  libraryPlans,
} from './libraryPlans'
import { createRoutineFromDefault } from './defaultRoutines'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { equipmentIds, sportIds } from './exercises'

describe('library plans', () => {
  it('has unique ids', () => {
    const ids = libraryPlans.map((plan) => plan.id)

    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('only rotates through existing library routines', () => {
    for (const plan of libraryPlans) {
      for (const id of plan.rotation) {
        expect(libraryRoutine(id), `${plan.id}: ${id}`).toBeDefined()
      }
    }
  })

  it('has each routine once, as they take turns', () => {
    for (const plan of libraryPlans) {
      expect(new Set(plan.rotation).size, plan.id).toBe(plan.rotation.length)
    }
  })

  it('suits between one and seven days a week', () => {
    for (const plan of libraryPlans) {
      expect(plan.dayCounts.length, plan.id).toBeGreaterThan(0)
      for (const days of plan.dayCounts) {
        expect(days, plan.id).toBeGreaterThanOrEqual(1)
        expect(days, plan.id).toBeLessThanOrEqual(7)
      }
    }
  })

  it('lists a level only when every routine suits it', () => {
    for (const plan of libraryPlans) {
      expect(plan.levels.length, plan.id).toBeGreaterThan(0)
      for (const routine of libraryPlanRoutines(plan)) {
        for (const level of plan.levels) {
          expect(routine.levels, `${plan.id}: ${routine.id} / ${level}`).toContain(level)
        }
      }
    }
  })

  it('derives equipment, sports and the longest session from the rotation', () => {
    for (const plan of libraryPlans) {
      const routines = libraryPlanRoutines(plan)
      const equipment = new Set(routines.flatMap((routine) => routine.equipment))
      const sports = new Set(routines.flatMap((routine) => routine.sports))

      expect(new Set(libraryPlanEquipment(plan))).toEqual(equipment)
      expect(new Set(libraryPlanSports(plan))).toEqual(sports)
      expect(libraryPlanLongestMinutes(plan)).toBeGreaterThan(0)

      for (const item of libraryPlanEquipment(plan)) {
        expect(equipmentIds).toContain(item)
      }
      for (const sport of libraryPlanSports(plan)) {
        expect(sportIds).toContain(sport)
      }
    }
  })

  it('has a figure of its own, of an exercise it has', () => {
    expect(new Set(libraryPlans.map(({ figure }) => figure)).size).toBe(libraryPlans.length)
    for (const plan of libraryPlans) {
      const exercises = libraryPlanRoutines(plan).flatMap((routine) =>
        createRoutineFromDefault(routine, 'en').blocks.flatMap((block) =>
          block.exercises.map(({ ref }) => exerciseCatalogId(ref)),
        ),
      )
      expect(exercises, plan.id).toContain(plan.figure)
    }
  })

  it('puts each plan in the group of who it is for', () => {
    const inGroup = (group: string) =>
      libraryPlans.filter((plan) => libraryPlanGroup(plan) === group).map(({ id }) => id)

    expect(inGroup('start')).toContain('bodyweight-start')
    expect(inGroup('home')).toEqual(['home-dumbbells', 'one-kettlebell', 'band-anywhere'])
    expect(inGroup('stronger')).toContain('barbell-5x5')
    expect(inGroup('sport')).toContain('start-running')
    for (const group of libraryPlanGroupIds) {
      expect(inGroup(group).length, group).toBeGreaterThan(0)
    }
  })
})
