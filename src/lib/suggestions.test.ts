import { beforeEach, describe, expect, it } from 'vitest'
import { limitationRules } from '@/data/planTemplates'
import type { GeneratorOptions } from './planGenerator'
import { saveGeneratorOptions } from './planGeneratorOptions'
import type { TrainingPlan } from './plans'
import { addDays } from './planProgress'
import { saveStarterAnswers } from './starter'
import { suggestedRoutines, suggestionPreferences } from './suggestions'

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
