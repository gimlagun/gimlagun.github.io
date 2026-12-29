// @vitest-environment node
import { describe, expect, it } from 'vitest'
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

/** The block kinds of the plan format, which the prompt explains. */
const planBlockKinds = ['sets', 'circuit', 'interval', 'amrap', 'emom', 'ladder', 'forTime']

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
      weekdays: [1, 3, 5],
      sessionMinutes: 45,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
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
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      sessionMinutes: 60,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
      notes: 'Warmup, six 6-minute blocks, 2-minute AMRAP',
      outputLanguage: 'en',
    })

    expect(brief).toContain('roundDurationSeconds')
    expect(brief).toContain('"kind": "amrap"')
    expect(brief).toContain('restSeconds is the rest between sets; it defaults to 90')
    expect(brief).toContain('set every rest field to 0')
    expect(brief).toContain('4 seconds per rep or calorie')
    expect(brief).toContain('no per-week variation')
    expect(brief).toContain('Routine names must be unique')
    expect(brief).toContain('one block per requested part')
  })

  it('names the training days, asks for a summary and adds training only when given', () => {
    const options = {
      goal: 'Hyrox',
      weekdays: [5, 1],
      sessionMinutes: 45,
      equipment: [],
      experience: 'beginner' as const,
      notes: '',
      outputLanguage: 'es',
    }
    const brief = buildPlanBrief(options)

    expect(brief).toContain('Training days: Monday (1), Friday (5)')
    expect(brief).toContain('a summary for the athlete, in Spanish')
    expect(brief).not.toContain('Recent training, from the app')
    expect(buildPlanBrief({ ...options, training: '- Workouts: 9' })).toContain(
      'Recent training, from the app\n- Workouts: 9\n',
    )
  })

  it('asks for a hands-free flow', () => {
    const brief = buildPlanBrief({
      goal: 'Conditioning',
      weekdays: [1, 3, 5],
      sessionMinutes: 45,
      equipment: ['barbell', 'bench'],
      experience: 'intermediate',
      notes: '',
      outputLanguage: 'en',
    })

    expect(brief).toContain('Hands-free flow')
    expect(brief).toContain('one window per set')
    expect(brief).toContain('tap after every repeat')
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
      weekdays: [2, 4],
      sessionMinutes: 30,
      equipment: [],
      experience: 'beginner',
      notes: '',
      outputLanguage: 'eu',
    })

    expect(brief).toContain('JSON rules')
    expect(brief).toContain('repeats until the athlete archives it')
    expect(brief).toContain('bodyweight only')
  })
})

describe('block kinds', () => {
  it('are all explained in the plan and repair prompts', () => {
    const brief = buildPlanBrief({
      goal: '',
      weekdays: [1],
      sessionMinutes: 30,
      equipment: [],
      experience: 'beginner',
      notes: '',
      outputLanguage: 'en',
    })
    const repair = buildRepairPrompt([], '')

    for (const kind of planBlockKinds) {
      expect(brief).toContain(`- "${kind}":`)
      expect(repair).toMatch(new RegExp(`block kinds: .*\\b${kind}\\b`))
    }
    for (const field of ['warmup', 'everySeconds', 'scheme', 'timeCapSeconds']) {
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
