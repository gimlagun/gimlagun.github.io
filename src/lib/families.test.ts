// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalog, exerciseFamily } from '@/data/exercises'
import { equipmentPresets, experienceLevelIds, type EquipmentPresetId } from '@/data/planTemplates'
import {
  blockExerciseIds,
  exerciseFitsOptions,
  generatePlan,
  type GeneratorOptions,
} from './planGenerator'

const optionsFor = (
  preset: EquipmentPresetId,
  experience: GeneratorOptions['experience'],
): GeneratorOptions => ({
  goal: 'fitness',
  sport: null,
  experience,
  weekdays: [1, 3, 5],
  sessionMinutes: 60,
  equipment: equipmentPresets[preset],
  easeOn: [],
})

/** The routines of a few plans, without their warm-ups. */
const sessions = (options: GeneratorOptions) =>
  Array.from({ length: 12 }, (_, seed) =>
    generatePlan(options, {
      seed,
      t: (key) => key,
      language: 'en',
      favoriteKeys: [],
      performedCatalogIds: [],
      useLibrary: false,
    }).source.routines.map(({ blocks }) => blocks.slice(1).flatMap(blockExerciseIds)),
  ).flat()

describe('families in generated sessions', () => {
  it('never puts two variants of one in a session with a full gym', () => {
    for (const experience of experienceLevelIds) {
      for (const ids of sessions(optionsFor('full-gym', experience))) {
        const families = [...new Set(ids)].flatMap((id) => exerciseFamily(id)?.steps[0]?.[0] ?? [])
        expect(new Set(families).size, ids.join()).toBe(families.length)
      }
    }
  })

  it('gives the knee push-up to beginners without weights only', () => {
    const has = (preset: EquipmentPresetId, experience: GeneratorOptions['experience']) =>
      sessions(optionsFor(preset, experience)).flat().includes('knee-push-up')
    expect(has('none', 'beginner')).toBe(true)
    expect(has('none', 'intermediate')).toBe(false)
    expect(has('full-gym', 'beginner')).toBe(false)
  })

  it('keeps the knee push-up from sore knees and wrists', () => {
    const knee = exerciseCatalog.find(({ id }) => id === 'knee-push-up')
    const allowed = (easeOn: GeneratorOptions['easeOn']) =>
      knee && exerciseFitsOptions(knee, { ...optionsFor('none', 'beginner'), easeOn })
    expect(allowed([])).toBe(true)
    expect(allowed(['knees'])).toBe(false)
    expect(allowed(['wrists'])).toBe(false)
  })
})
