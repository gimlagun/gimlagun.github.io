import { beforeEach, describe, expect, it } from 'vitest'
import { defaultRoutines } from '@/data/defaultRoutines'
import { equipmentPresetIds, equipmentPresets } from '@/data/planTemplates'
import { matchesEquipment } from './filter'
import {
  defaultStarterAnswers,
  firstDayOf,
  notForFirstVisit,
  loadStarterAnswers,
  saveStarterAnswers,
  starterMinutes,
  starterRoutines,
} from './starter'
import { writeJson } from './storage'

describe('starterRoutines', () => {
  const answers = equipmentPresetIds.flatMap((equipment) =>
    starterMinutes.map((minutes) => ({ equipment, minutes })),
  )

  it.each(answers)('offers three doable routines for $equipment, $minutes min', (answer) => {
    const routines = starterRoutines(answer)

    expect(routines).toHaveLength(3)
    expect(routines[0]?.levels).toContain('beginner')
    for (const routine of routines) {
      expect(matchesEquipment(equipmentPresets[answer.equipment], routine.equipment)).toBe(true)
    }
  })

  it('starts a gym beginner with a full-body day', () => {
    expect(starterRoutines(defaultStarterAnswers).map((routine) => routine.id)).toEqual([
      'full-body-a',
      'full-body-b',
      'machines-a',
    ])
  })
})

describe('first visit exclusions and second days', () => {
  const everyAnswer = equipmentPresetIds.flatMap((equipment) =>
    starterMinutes.map((minutes) => ({ equipment, minutes })),
  )
  const everyOffer = everyAnswer.map((answer) => starterRoutines(answer, defaultRoutines.length))

  it('only lists routines that exist', () => {
    const ids = defaultRoutines.map((routine) => routine.id)
    for (const id of notForFirstVisit) {
      expect(ids).toContain(id)
    }
  })

  it('never offers the routines it leaves out', () => {
    for (const offer of everyOffer) {
      expect(offer.filter((routine) => notForFirstVisit.has(routine.id))).toEqual([])
    }
  })

  it('has a first day for every second day of the library', () => {
    for (const routine of defaultRoutines.filter((item) => item.id.endsWith('-b'))) {
      expect(firstDayOf(routine), routine.id).toBeDefined()
    }
    expect(firstDayOf(defaultRoutines[0] as (typeof defaultRoutines)[number])).toBeUndefined()
  })

  it('pairs a second day with day a or the plain id', () => {
    const find = (id: string) => defaultRoutines.find((routine) => routine.id === id)
    expect(firstDayOf(find('bodyweight-basics-b') as never)?.id).toBe('bodyweight-basics')
    expect(firstDayOf(find('full-body-b') as never)?.id).toBe('full-body-a')
  })

  it('never offers a second day before its first day, or without it', () => {
    for (const offer of everyOffer) {
      offer.forEach((routine, index) => {
        const first = firstDayOf(routine)
        if (first) {
          const at = offer.findIndex((item) => item.id === first.id)
          expect(at, routine.id).toBeGreaterThanOrEqual(0)
          expect(at, routine.id).toBeLessThan(index)
        }
      })
    }
  })
})

describe('starter answers', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the last answers', () => {
    expect(loadStarterAnswers()).toBeNull()
    saveStarterAnswers({ equipment: 'home', minutes: 20 })
    expect(loadStarterAnswers()).toEqual({ equipment: 'home', minutes: 20 })
  })

  it('ignores answers it does not know', () => {
    writeJson('starter', { equipment: 'boat', minutes: 20 })
    expect(loadStarterAnswers()).toBeNull()
  })
})
