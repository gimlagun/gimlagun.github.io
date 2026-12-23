import { describe, expect, it } from 'vitest'
import { equipmentIds, exerciseCatalog } from '@/data/exercises'
import { buildCatalogIndex, buildPlanBrief, buildRepairPrompt } from './planPrompt'
import type { PlanSourceError } from './planSource'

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
    const rows = index
      .split('\n')
      .filter((line) => line.trim() !== '' && !line.startsWith('## '))

    expect(rows).toHaveLength(exerciseCatalog.length)
  })

  it('uses the requested catalog language', () => {
    const index = buildCatalogIndex({ equipment: ['barbell', 'bench'], language: 'es' })

    expect(index).toContain('Press de banca')
  })
})

describe('buildPlanBrief', () => {
  it('contains the schema, constraints and output language', () => {
    const brief = buildPlanBrief({
      goal: 'Get stronger',
      daysPerWeek: 3,
      sessionMinutes: 45,
      weeks: 8,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
      notes: 'Bad shoulder',
      outputLanguage: 'eu',
    })

    expect(brief).toContain('planSourceVersion')
    expect(brief).toContain('Get stronger')
    expect(brief).toContain('45 minutes')
    expect(brief).toContain('Bad shoulder')
    expect(brief).toContain('Language for routine names and descriptions: eu')
    expect(brief).toContain('bench-press')
  })

  it('stays in English regardless of the output language', () => {
    const brief = buildPlanBrief({
      goal: '',
      daysPerWeek: 2,
      sessionMinutes: 30,
      weeks: null,
      equipment: [],
      experience: 'beginner',
      notes: '',
      outputLanguage: 'eu',
    })

    expect(brief).toContain('Output rules')
    expect(brief).toContain('open-ended')
    expect(brief).toContain('bodyweight only')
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
