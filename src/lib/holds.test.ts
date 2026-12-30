// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { alternativeExercises, exerciseCatalogById } from '@/data/exercises'
import { equipmentPresets, stillHoldIds } from '@/data/planTemplates'
import { lastResortIds } from './sessionFit'

describe('holds of an exercise with repetitions', () => {
  it('are short, for any level and offered in place of the exercise they stop', () => {
    const stops = {
      'chin-over-bar-hold': 'chin-up',
      'split-squat-hold': 'split-squat',
      'calf-raise-hold': 'standing-calf-raise',
      'single-leg-bridge-hold': 'single-leg-glute-bridge',
    }
    expect(Object.keys(stops)).toEqual(stillHoldIds)
    for (const [id, repeated] of Object.entries(stops)) {
      const entry = exerciseCatalogById.get(id)
      expect(entry).toMatchObject({ metric: 'time', level: 1 })
      expect(entry?.defaultValue).toBeLessThanOrEqual(30)
      const offered = exerciseCatalogById.get(repeated)
      expect(offered && alternativeExercises(offered).map((other) => other.id)).toContain(id)
    }
  })

  it('never lead a generated session with a full gym', () => {
    for (const goal of ['strength', 'muscle', 'fitness'] as const) {
      expect(lastResortIds('main', { goal, equipment: equipmentPresets['full-gym'] })).toEqual(
        expect.arrayContaining(stillHoldIds),
      )
    }
  })
})
