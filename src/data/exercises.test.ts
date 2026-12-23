// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  alternativeExercises,
  equipmentIds,
  exerciseAlternativeGroups,
  exerciseCatalog,
  exerciseLevels,
  localizedText,
  movementPatternIds,
  muscleIds,
  muscleWork,
  sportIds,
} from './exercises'
import type { EquipmentId, MovementPatternId } from './exercises'

const languages = ['en', 'es', 'eu'] as const

describe('exercise catalog', () => {
  it('has a name and description in every supported language', () => {
    for (const exercise of exerciseCatalog) {
      for (const language of languages) {
        expect(exercise.name[language].trim()).not.toBe('')
        expect(exercise.description[language].trim()).not.toBe('')
      }
    }
  })

  it('documents the benefits, risks and technique of every exercise', () => {
    for (const exercise of exerciseCatalog) {
      expect(exercise.benefits).toBeDefined()
      if (!exercise.benefits) {
        continue
      }

      for (const language of languages) {
        expect(exercise.benefits[language].trim()).not.toBe('')
      }

      for (const detail of [exercise.risks, exercise.instructions]) {
        expect(detail, exercise.id).toBeDefined()
        if (!detail) {
          continue
        }
        for (const language of languages) {
          expect(detail[language].trim()).not.toBe('')
        }
      }
    }
  })

  it('tags every exercise with primary muscles, equipment and known sports', () => {
    for (const exercise of exerciseCatalog) {
      expect(exercise.muscles.length).toBeGreaterThan(0)
      for (const muscle of exercise.muscles) {
        expect(muscleIds).toContain(muscle)
      }
      expect(exercise.equipment.length).toBeGreaterThan(0)
      expect(new Set(exercise.equipment).size).toBe(exercise.equipment.length)
      for (const equipment of exercise.equipment) {
        expect(equipmentIds).toContain(equipment)
      }
      // `bodyweight` means nothing else is needed, so it never sits next to other gear.
      if (exercise.equipment.includes('bodyweight')) {
        expect(exercise.equipment).toEqual(['bodyweight'])
      }
      expect(exercise.sports.length).toBeGreaterThan(0)
      for (const sport of exercise.sports) {
        expect(sportIds).toContain(sport)
      }
    }
  })

  it('tags every exercise with a movement pattern and a level', () => {
    for (const exercise of exerciseCatalog) {
      expect(movementPatternIds).toContain(exercise.pattern)
      expect(exerciseLevels).toContain(exercise.level)
    }
  })

  it('offers a level-1 bodyweight option for the main patterns, except the documented gaps', () => {
    const requiredPatterns: { pattern: MovementPatternId; equipment: EquipmentId[] }[] = [
      { pattern: 'squat', equipment: ['bodyweight'] },
      { pattern: 'lunge', equipment: ['bodyweight'] },
      { pattern: 'hinge', equipment: ['bodyweight'] },
      { pattern: 'h-push', equipment: ['bodyweight'] },
      { pattern: 'v-push', equipment: ['bodyweight'] },
      { pattern: 'h-pull', equipment: ['bodyweight'] },
      { pattern: 'v-pull', equipment: ['bodyweight', 'pull-up-bar'] },
      { pattern: 'core', equipment: ['bodyweight'] },
    ]

    const uncovered = requiredPatterns
      .filter(
        ({ pattern, equipment }) =>
          !exerciseCatalog.some(
            (exercise) =>
              exercise.pattern === pattern &&
              exercise.level === 1 &&
              exercise.equipment.every((item) => equipment.includes(item)),
          ),
      )
      .map(({ pattern }) => pattern)

    // No level-1 bodyweight entry exists for these yet: horizontal pulls need
    // a bar or a band, and the easiest bodyweight vertical press (pike
    // push-up) is already intermediate. Add catalog entries instead of
    // mislabeling existing ones to make this pass.
    expect(uncovered).toEqual(['v-push', 'h-pull'])
  })

  it('pins the pattern and level of representative exercises', () => {
    const byId = (id: string) => exerciseCatalog.find((exercise) => exercise.id === id)

    expect(byId('push-up')).toMatchObject({ pattern: 'h-push', level: 1 })
    expect(byId('deadlift')).toMatchObject({ pattern: 'hinge' })
    expect(byId('pull-up')).toMatchObject({ pattern: 'v-pull' })
  })

  it('ranks every worked muscle from primary to supporting', () => {
    for (const exercise of exerciseCatalog) {
      const work = muscleWork(exercise.muscles)
      expect(work.map((entry) => entry.muscle)).toEqual(exercise.muscles)
      for (const entry of work) {
        expect(entry.level).toBeGreaterThan(0)
        expect(entry.level).toBeLessThanOrEqual(100)
      }

      const levels = work.map((entry) => entry.level)
      expect(levels[0]).toBe(100)
      expect([...levels].sort((a, b) => b - a)).toEqual(levels)
    }

    expect(muscleWork(['chest'])).toEqual([{ muscle: 'chest', level: 100 }])
  })

  it('only relates existing exercises, without repeats or self references', () => {
    const ids = new Set(exerciseCatalog.map((exercise) => exercise.id))

    for (const group of exerciseAlternativeGroups) {
      expect(group.length).toBeGreaterThan(1)
      expect(new Set(group).size).toBe(group.length)
      for (const id of group) {
        expect(ids).toContain(id)
      }
    }
  })

  it('resolves alternatives in both directions', () => {
    const bench = exerciseCatalog.find((exercise) => exercise.id === 'bench-press')
    const dumbbell = exerciseCatalog.find((exercise) => exercise.id === 'dumbbell-bench-press')
    if (!bench || !dumbbell) {
      throw new Error('Expected bench press variants in the catalog')
    }

    expect(alternativeExercises(bench).map((exercise) => exercise.id)).toContain(
      'dumbbell-bench-press',
    )
    expect(alternativeExercises(dumbbell).map((exercise) => exercise.id)).toContain('bench-press')
  })

  it('localizes by base language and falls back to English', () => {
    const text = { en: 'Plank', es: 'Plancha', eu: 'Plank-a' }

    expect(localizedText(text, 'es-ES')).toBe('Plancha')
    expect(localizedText(text, 'eu')).toBe('Plank-a')
    expect(localizedText(text, 'fr')).toBe('Plank')
  })
})
