// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { formatKinds } from './blockHelpers'
import { equipmentIds, exerciseCatalog } from '@/data/exercises'
import { defaultRoutines } from '@/data/defaultRoutines'
import {
  PLAN_SOURCE_SCHEMA_EXAMPLE,
  buildCatalogIndex,
  buildLibraryIndex,
  buildPlanBrief,
  buildRepairPrompt,
} from './planPrompt'
import { validatePlanSource, type PlanSourceError } from './planSource'

describe('buildCatalogIndex', () => {
  it('lists doable exercises and always keeps bodyweight', () => {
    const index = buildCatalogIndex({ equipment: ['barbell', 'bench'] })

    expect(index).toContain('bench-press')
    expect(index).toContain('push-up')
    expect(index).not.toContain('dumbbell-bench-press')
  })

  it('keeps each line compact, with a short suffix for the default target', () => {
    const index = buildCatalogIndex({ equipment: ['dumbbell', 'bike'] })

    expect(index).toContain('push-up | Push-up | 15')
    expect(index).toContain('plank | Plank | 60s')
    expect(index).toContain('farmer-carry | Farmer carry | 40m')
    expect(index).toContain('assault-bike | Assault bike | 15cal')
  })

  it('lists the whole catalog for the selected equipment instead of truncating it', () => {
    const index = buildCatalogIndex({ equipment: [...equipmentIds] })
    const rows = index.split('\n').filter((line) => line.trim() !== '' && !line.startsWith('## '))

    expect(rows).toHaveLength(exerciseCatalog.length)
  })

  it('uses the requested catalog language', () => {
    const index = buildCatalogIndex({ equipment: ['barbell', 'bench'], language: 'es' })

    expect(index).toContain('Press de banca')
  })
})

describe('buildLibraryIndex', () => {
  it('lists every routine when the user has every piece of equipment', () => {
    const index = buildLibraryIndex({ equipment: [...equipmentIds] })
    const rows = index.split('\n').filter((line) => line.trim() !== '')

    expect(rows).toHaveLength(defaultRoutines.length)
    expect(index).toContain('full-body-a')
  })

  it('filters by the equipment the user has', () => {
    const index = buildLibraryIndex({ equipment: ['barbell', 'bench'] })

    expect(index).toContain('strength-5x5-a')
    expect(index).not.toContain('full-body-a')
  })

  it('localizes names', () => {
    expect(buildLibraryIndex({ equipment: [...equipmentIds], language: 'es' })).toContain(
      'Cuerpo completo A',
    )
  })
})

describe('buildPlanBrief', () => {
  it('contains the schema, constraints and output language', () => {
    const brief = buildPlanBrief({
      goal: 'Get stronger',
      timesPerWeek: 3,
      sessionMinutes: 45,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
      easeOn: [],
      notes: 'Bad shoulder',
      outputLanguage: 'eu',
    })

    expect(brief).toContain('planSourceVersion')
    expect(brief).toContain('Get stronger')
    expect(brief).toContain('45 minutes')
    expect(brief).toContain('Bad shoulder')
    expect(brief).toContain(
      'Language for plan and routine names, descriptions and free-text exercise names: Basque',
    )
    expect(brief).toContain('bench-press')
  })

  it('explains block timing, rest defaults and plan repetition', () => {
    const brief = buildPlanBrief({
      goal: 'Conditioning',
      timesPerWeek: 7,
      sessionMinutes: 60,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
      easeOn: [],
      notes: 'Warmup, six 6-minute blocks, 2-minute AMRAP',
      outputLanguage: 'en',
    })

    expect(brief).toContain('"format": "amrap"')
    expect(brief).toContain('restBetweenRoundsSeconds to 90')
    expect(brief).toContain('set every rest field to 0')
    expect(brief).toContain('4 seconds per rep or calorie')
    expect(brief).toContain('A plan is a list of sessions that take turns')
    expect(brief).toContain('Routine names must be unique')
    expect(brief).toContain('one block per requested part')
  })

  it('names the times a week, asks for a summary and adds training only when given', () => {
    const options = {
      goal: 'Hyrox',
      timesPerWeek: 2,
      sessionMinutes: 45,
      equipment: [],
      experience: 'beginner' as const,
      easeOn: [],
      notes: '',
      outputLanguage: 'es',
    }
    const brief = buildPlanBrief(options)

    expect(brief).toContain('Workouts per week: 2')
    expect(brief).toContain('a summary for the athlete, in Spanish')
    expect(brief).not.toContain('Recent training, from the app')
    expect(buildPlanBrief({ ...options, training: '- Workouts: 9' })).toContain(
      'Recent training, from the app\n- Workouts: 9\n',
    )
  })

  it('asks for a hands-free flow', () => {
    const brief = buildPlanBrief({
      goal: 'Conditioning',
      timesPerWeek: 3,
      sessionMinutes: 45,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
      easeOn: [],
      notes: '',
      outputLanguage: 'en',
    })

    expect(brief).toContain('Hands-free flow')
    expect(brief).toContain('prefer every and timed to untilDone')
  })

  it('ships an example that the importer accepts and that fits any equipment', () => {
    const parsed: unknown = JSON.parse(PLAN_SOURCE_SCHEMA_EXAMPLE)

    expect(validatePlanSource(parsed).ok).toBe(true)
    expect(PLAN_SOURCE_SCHEMA_EXAMPLE).not.toContain('"weightKg"')
    expect(PLAN_SOURCE_SCHEMA_EXAMPLE).not.toContain('Bike')
  })

  it('stays in English regardless of the output language', () => {
    const brief = buildPlanBrief({
      goal: '',
      timesPerWeek: 2,
      sessionMinutes: 30,
      equipment: [],
      experience: 'beginner',
      easeOn: [],
      notes: '',
      outputLanguage: 'eu',
    })

    expect(brief).toContain('JSON rules')
    expect(brief).toContain('waits until the athlete trains')
    expect(brief).toContain('bodyweight only')
  })
})

describe('block formats', () => {
  it('are all explained in the plan and repair prompts, with an example', () => {
    const brief = buildPlanBrief({
      goal: '',
      timesPerWeek: 1,
      sessionMinutes: 30,
      equipment: [],
      experience: 'beginner',
      easeOn: [],
      notes: '',
      outputLanguage: 'en',
    })
    const repair = buildRepairPrompt([], '')

    for (const format of formatKinds) {
      expect(brief).toContain(`- "${format}":`)
      expect(repair).toMatch(new RegExp(`Formats: .*\\b${format}\\b`))
      expect(PLAN_SOURCE_SCHEMA_EXAMPLE).toContain(`"format": "${format}"`)
    }
    for (const field of ['warmup', 'everySeconds', 'timeCapSeconds', 'repeat', '"8-10"', '"max"']) {
      expect(brief).toContain(field)
      expect(repair).toContain(field)
    }
  })
})

describe('buildRepairPrompt', () => {
  it('includes the errors and the original answer', () => {
    const errors: PlanSourceError[] = [
      { code: 'missingRoutine', path: 'days[0].routine', detail: 'Nope' },
    ]
    const repair = buildRepairPrompt(errors, '{"broken": true}')

    expect(repair).toContain('days[0].routine: missingRoutine (Nope)')
    expect(repair).toContain('{"broken": true}')
    expect(repair).toContain('planSourceVersion')
  })
})
