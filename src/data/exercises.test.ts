// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  alternativeExercises,
  equipmentIds,
  exerciseAlternativeGroups,
  exerciseFamilies,
  exerciseCatalog,
  exerciseLevels,
  localizedText,
  movementPatternIds,
  muscleIds,
  muscleWork,
  sportIds,
} from './exercises'
import type { EquipmentId, ExerciseCategoryId, MovementPatternId, MuscleId } from './exercises'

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

  it('gives every distance exercise a pace for the time estimate', () => {
    for (const exercise of exerciseCatalog) {
      if (exercise.metric === 'distance') {
        expect(exercise.paceSecondsPerMeter, exercise.id).toBeGreaterThan(0)
      } else {
        expect(exercise.paceSecondsPerMeter, exercise.id).toBeUndefined()
      }
    }
  })

  it('explains every exercise in steps, with the mistakes and options apart', () => {
    // The screen adds the label, so a text never carries it.
    const label = /common mistake|error común|errores comunes|ohiko akats/i
    for (const { id, instructions } of exerciseCatalog) {
      const { steps, mistakes = [], options = [] } = instructions
      expect(steps.length, id).toBeGreaterThanOrEqual(2)
      expect(steps.length, id).toBeLessThanOrEqual(6)
      expect(mistakes.length, id).toBeLessThanOrEqual(3)
      for (const text of [...steps, ...mistakes, ...options]) {
        for (const language of languages) {
          expect(text[language], id).toMatch(/^[\p{Lu}\d].*\.$/u)
          expect(text[language], id).not.toMatch(label)
        }
      }
    }
  })

  it('documents the benefits and risks of every exercise', () => {
    for (const exercise of exerciseCatalog) {
      expect(exercise.benefits).toBeDefined()
      if (!exercise.benefits) {
        continue
      }

      for (const language of languages) {
        expect(exercise.benefits[language].trim()).not.toBe('')
      }

      expect(exercise.risks, exercise.id).toBeDefined()
      for (const language of languages) {
        expect(exercise.risks?.[language].trim(), exercise.id).not.toBe('')
      }
    }
  })

  it('tags every exercise with primary muscles, equipment and known sports', () => {
    for (const exercise of exerciseCatalog) {
      const muscles = muscleWork(exercise).map((entry) => entry.muscle)
      expect(muscles.length).toBeGreaterThan(0)
      for (const muscle of muscles) {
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

  it('keeps optional equipment apart from what is needed', () => {
    for (const { id, equipment, optionalEquipment } of exerciseCatalog) {
      for (const item of optionalEquipment ?? []) {
        expect(equipmentIds, id).toContain(item)
        expect(equipment, id).not.toContain(item)
      }
    }
  })

  it('says in every language how to hold optional dumbbells', () => {
    // A jump lunge with weight is for people who already know how, so its text leaves it out.
    const optional = exerciseCatalog.filter(
      ({ id, optionalEquipment }) => id !== 'jump-lunge' && optionalEquipment?.includes('dumbbell'),
    )
    expect(optional.length).toBeGreaterThan(0)
    for (const { id, instructions } of optional) {
      const texts = [...instructions.steps, ...(instructions.options ?? [])]
      const said = (language: 'en' | 'es' | 'eu') => texts.map((text) => text[language]).join(' ')
      expect(said('en'), id).toMatch(/dumbbell/)
      expect(said('es'), id).toMatch(/mancuerna/)
      expect(said('eu'), id).toMatch(/mankuerna/)
    }
  })

  it('files strength exercises under the group of their primary muscle', () => {
    // cardio, mobility and fullBody describe how an exercise is used, not a muscle group.
    const groupOf: Partial<Record<MuscleId, ExerciseCategoryId>> = {
      chest: 'chest',
      lats: 'back',
      'upper-back': 'back',
      neck: 'back',
      'lower-back': 'back',
      'front-delts': 'shoulders',
      'side-delts': 'shoulders',
      'rear-delts': 'shoulders',
      'rotator-cuff': 'shoulders',
      biceps: 'arms',
      triceps: 'arms',
      forearms: 'arms',
      abs: 'core',
      obliques: 'core',
      glutes: 'legs',
      quads: 'legs',
      hamstrings: 'legs',
      adductors: 'legs',
      'hip-flexors': 'legs',
      calves: 'legs',
      ankles: 'legs',
    }
    const mismatches = exerciseCatalog
      .filter((exercise) => !['cardio', 'mobility', 'fullBody'].includes(exercise.category))
      .filter(
        (exercise) => groupOf[muscleWork(exercise)[0]?.muscle as MuscleId] !== exercise.category,
      )
      .map((exercise) => exercise.id)

    expect(mismatches).toEqual([])
  })

  it('has no two exercises with the same name', () => {
    for (const language of languages) {
      const names = exerciseCatalog.map((exercise) => exercise.name[language].toLowerCase())
      expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([])
    }
  })

  it('tags every exercise with a movement pattern and a level', () => {
    for (const exercise of exerciseCatalog) {
      expect(movementPatternIds).toContain(exercise.pattern)
      expect(exerciseLevels).toContain(exercise.level)
    }
  })

  it('offers a level-1 bodyweight option for the main patterns', () => {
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

    expect(uncovered).toEqual([])
  })

  it('offers level-1 bodyweight and dumbbell options for the main patterns', () => {
    const patterns: MovementPatternId[] = [
      'squat',
      'lunge',
      'hinge',
      'h-push',
      'v-push',
      'h-pull',
      'v-pull',
    ]
    const has = (pattern: MovementPatternId, level: number, equipment: EquipmentId[]) =>
      exerciseCatalog.some(
        (exercise) =>
          exercise.pattern === pattern &&
          exercise.level === level &&
          [exercise.equipment, exercise.optionalEquipment ?? exercise.equipment].some((gear) =>
            gear.every((item) => equipment.includes(item)),
          ),
      )

    const uncovered: string[] = []
    for (const pattern of patterns) {
      // A vertical pull may use the bar it hangs from.
      const bodyweight: EquipmentId[] =
        pattern === 'v-pull' ? ['bodyweight', 'pull-up-bar'] : ['bodyweight']
      if (!has(pattern, 1, bodyweight)) {
        uncovered.push(`${pattern}:bodyweight`)
      }
      if (!has(pattern, 1, ['dumbbell', 'bench'])) {
        uncovered.push(`${pattern}:dumbbell`)
      }
    }

    // A vertical pull needs a bar or a cable: with dumbbells the closest
    // movement is a pullover, which is isolation, so v-pull has no dumbbell
    // entry. Every other pattern has both options.
    expect(uncovered).toEqual(['v-pull:dumbbell'])
  })

  it('offers an advanced option for the main strength patterns', () => {
    const patterns: MovementPatternId[] = ['squat', 'hinge', 'h-push', 'v-pull']
    const missing = patterns.filter(
      (pattern) =>
        !exerciseCatalog.some((exercise) => exercise.pattern === pattern && exercise.level === 3),
    )

    expect(missing).toEqual([])
  })

  it('pins the pattern and level of representative exercises', () => {
    const byId = (id: string) => exerciseCatalog.find((exercise) => exercise.id === id)

    expect(byId('push-up')).toMatchObject({ pattern: 'h-push', level: 1 })
    expect(byId('deadlift')).toMatchObject({ pattern: 'hinge' })
    expect(byId('pull-up')).toMatchObject({ pattern: 'v-pull' })
  })

  it('lists muscles from the highest level to the lowest', () => {
    for (const exercise of exerciseCatalog) {
      const levels = muscleWork(exercise).map((entry) => entry.level)
      expect(
        [...levels].sort((a, b) => b - a),
        exercise.id,
      ).toEqual(levels)
    }
  })

  it('scores training, never mobility work', () => {
    for (const exercise of exerciseCatalog) {
      const levels = muscleWork(exercise).map((entry) => entry.level)
      const isMobility = exercise.pattern === 'mobility'
      expect(
        levels.every((level) => (isMobility ? level === 0 : level > 0)),
        exercise.id,
      ).toBe(true)
    }
  })

  it('keeps the top level for strength work', () => {
    const cardio = exerciseCatalog.filter((exercise) => exercise.pattern === 'cardio')
    for (const exercise of cardio) {
      for (const { level } of muscleWork(exercise)) {
        expect(level, exercise.id).toBeLessThan(4)
      }
    }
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

  it('puts every family in steps of existing exercises of one kind', () => {
    const seen = new Set<string>()
    for (const [main, steps] of Object.entries(exerciseFamilies)) {
      const entries = steps.flat().map((id) => exerciseCatalog.find((entry) => entry.id === id))
      expect(steps.flat()).toContain(main)
      expect(steps.length).toBeGreaterThan(1)
      expect(new Set(entries.map((entry) => entry?.pattern)).size, main).toBe(1)
      expect(new Set(entries.map((entry) => entry?.metric)).size, main).toBe(1)
      for (const id of steps.flat()) {
        expect(
          exerciseCatalog.some((entry) => entry.id === id),
          id,
        ).toBe(true)
        expect(seen.has(id), id).toBe(false)
        seen.add(id)
      }
      // Whoever may do a step may do the ones before it. Within a step the lowest level counts.
      const levels = steps.map((ids) =>
        Math.min(...ids.map((id) => exerciseCatalog.find((e) => e.id === id)?.level ?? 0)),
      )
      expect(levels).toEqual([...levels].sort((a, b) => a - b))
    }
  })

  it('gives the nearest steps of the family before other alternatives', () => {
    const alternativesOf = (id: string) => {
      const entry = exerciseCatalog.find((exercise) => exercise.id === id)
      return entry ? alternativeExercises(entry).map((exercise) => exercise.id) : []
    }

    expect(alternativesOf('push-up').slice(0, 5)).toEqual([
      'fist-push-up',
      'incline-push-up',
      'decline-push-up',
      'diamond-push-up',
      'hindu-push-up',
    ])
    expect(alternativesOf('wall-push-up')[0]).toBe('incline-push-up')
    const all = alternativesOf('archer-push-up')
    expect(all.indexOf('wall-push-up')).toBeLessThan(all.indexOf('bench-press'))
    expect(new Set(all).size).toBe(all.length)
  })

  it('localizes by base language and falls back to English', () => {
    const text = { en: 'Plank', es: 'Plancha', eu: 'Ohola' }

    expect(localizedText(text, 'es-ES')).toBe('Plancha')
    expect(localizedText(text, 'eu')).toBe('Ohola')
    expect(localizedText(text, 'fr')).toBe('Plank')
  })
})
