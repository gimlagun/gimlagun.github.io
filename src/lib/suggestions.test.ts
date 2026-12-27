import { beforeEach, describe, expect, it } from 'vitest'
import { equipmentForPreset, limitationRules } from '@/data/planTemplates'
import type { GeneratorOptions } from './planGenerator'
import { saveGeneratorOptions } from './planGeneratorOptions'
import type { TrainingPlan } from './plans'
import { addDays } from './planProgress'
import { updateProfile } from './profile'
import { saveStarterAnswers } from './starter'
import { suggestedRoutines, suggestionPreferences, swapPreferences } from './suggestions'

const today = '2026-12-24'

const options = (extra: Partial<GeneratorOptions> = {}): GeneratorOptions => ({
  goal: 'strength',
  sport: null,
  experience: 'intermediate',
  weekdays: [1, 3, 5],
  sessionMinutes: 45,
  equipment: ['barbell', 'bench', 'dumbbell', 'pull-up-bar'],
  easeOn: [],
  ...extra,
})

const suggest = (answers: GeneratorOptions, date = today, excludeIds = new Set<string>()) =>
  suggestedRoutines({ options: answers, excludeIds, today: date })

describe('suggestedRoutines', () => {
  it('keeps the same three all day and changes them over the week', () => {
    const ids = (date: string) => suggest(options(), date).map((routine) => routine.id)

    expect(ids(today)).toHaveLength(3)
    expect(ids(today)).toEqual(ids(today))
    const week = Array.from({ length: 7 }, (_, index) => ids(addDays(today, index)).join())
    expect(new Set(week).size).toBeGreaterThan(3)
  })

  it('leaves out what the user already has', () => {
    const first = suggest(options()).map((routine) => routine.id)
    const second = suggest(options(), today, new Set(first)).map((routine) => routine.id)

    expect(second).toHaveLength(3)
    expect(second.filter((id) => first.includes(id))).toEqual([])
  })

  it('needs only bodyweight when no equipment was chosen', () => {
    const routines = suggest(options({ equipment: [] }))

    expect(routines.length).toBeGreaterThan(0)
    for (const routine of routines) {
      expect(routine.equipment.filter((id) => id !== 'bodyweight')).toEqual([])
    }
  })

  it('respects the areas to go easy on', () => {
    const routines = suggest(options({ easeOn: ['knees'] }))
    const ids = routines.flatMap((routine) =>
      routine.blocks.flatMap((block) =>
        block.kind === 'sets'
          ? [block.exercise.catalogId]
          : block.kind === 'interval'
            ? []
            : block.exercises.map((exercise) => exercise.catalogId),
      ),
    )

    expect(ids.length).toBeGreaterThan(0)
    expect(ids.filter((id) => limitationRules.knees.excludeIds.includes(id))).toEqual([])
  })
})

describe('suggestionPreferences', () => {
  beforeEach(() => localStorage.clear())

  it('prefers the active plan, then the generator, then the first-run answers', () => {
    saveStarterAnswers({ equipment: 'none', minutes: 20 })
    expect(suggestionPreferences([])).toMatchObject({ sessionMinutes: 20 })

    saveGeneratorOptions(options({ sessionMinutes: 60 }))
    expect(suggestionPreferences([])).toMatchObject({ sessionMinutes: 60 })

    const plan: TrainingPlan = {
      id: 'plan',
      name: 'Plan',
      description: '',
      startDate: today,
      days: [],
      status: 'active',
      generator: { options: options({ sessionMinutes: 30 }), seed: 1 },
      createdAt: today,
      updatedAt: today,
    }
    expect(suggestionPreferences([plan])).toMatchObject({ sessionMinutes: 30 })
  })
})

describe('with a profile', () => {
  const planWith = (answers: GeneratorOptions) =>
    ({ generator: { options: answers } }) as TrainingPlan

  beforeEach(() => window.localStorage.clear())

  it('puts its answers over what the suggestions know', () => {
    updateProfile({ experience: 'advanced', easeOn: ['jumping'] })

    expect(suggestionPreferences([])).toMatchObject({
      experience: 'advanced',
      easeOn: ['jumping'],
    })
    expect(suggestionPreferences([planWith(options())]).experience).toBe('advanced')
  })

  it('only adds sore areas to a plan when swapping', () => {
    updateProfile({ experience: 'advanced', equipment: [], easeOn: ['knees', 'jumping'] })
    const plan = options({ easeOn: ['wrists', 'knees'] })

    expect(swapPreferences([planWith(plan)])).toEqual({
      ...plan,
      easeOn: ['wrists', 'knees', 'jumping'],
    })
  })

  it('answers the swap picker from the profile alone, and not from nothing', () => {
    expect(swapPreferences([])).toBeNull()

    updateProfile({ easeOn: ['jumping'] })
    expect(swapPreferences([], 'beginner')).toMatchObject({
      experience: 'beginner',
      equipment: equipmentForPreset('full-gym'),
      easeOn: ['jumping'],
    })
  })

  it('puts it over the generator answers when swapping', () => {
    saveGeneratorOptions(options())
    updateProfile({ experience: 'beginner' })

    expect(swapPreferences([])).toEqual(options({ experience: 'beginner' }))
  })
})
