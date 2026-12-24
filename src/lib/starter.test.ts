import { beforeEach, describe, expect, it } from 'vitest'
import { equipmentPresetIds, equipmentPresets } from '@/data/planTemplates'
import { matchesEquipment } from './filter'
import {
  defaultStarterAnswers,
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
      'machine-circuit',
    ])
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
