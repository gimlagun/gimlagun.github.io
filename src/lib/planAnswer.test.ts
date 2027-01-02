// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { fixPlanAnswer, relaxJson } from './planAnswer'
import { buildPlanBrief, buildRepairPrompt } from './planPrompt'
import {
  defaultExerciseChoices,
  parsePlanSource,
  resolveCatalogExercise,
  type PlanSource,
} from './planSource'

const plan = {
  planSourceVersion: 1,
  name: 'Fuerza',
  days: [{ routine: 'Full body A' }],
  routines: [
    { name: 'Full body A', blocks: [{ kind: 'sets', exercise: 'deadlift', sets: 5, reps: 5 }] },
  ],
}
const json = JSON.stringify(plan, null, 2)

function parsed(text: string) {
  const result = parsePlanSource(text)
  if (!result.ok) {
    throw new Error(JSON.stringify(result.errors))
  }
  return result
}

function withBlock(block: Record<string, unknown>) {
  return JSON.stringify({
    ...plan,
    routines: [{ name: 'Full body A', blocks: [{ kind: 'sets', exercise: 'deadlift', ...block }] }],
  })
}

describe('relaxed JSON', () => {
  it.each([
    ['curly quotes', json.replace(/"([^"]*)"/g, '“$1”')],
    ['a trailing comma', json.replace(/\}\s*$/, ',}')],
    ['comments', json.replace('{', '{ // the plan\n /* v1 */')],
    ['no-break spaces', json.replaceAll('  ', '\u00a0 ')],
    ['curly quotes after prose', `Aquí tienes “tu plan”:\n${json.replace(/"([^"]*)"/g, '“$1”')}`],
  ])('reads a plan with %s', (_, text) => {
    expect(parsed(text).source).toMatchObject(plan)
  })

  it('keeps the text between quotes', () => {
    expect(relaxJson('{"a": "see https://x.y, “ok”, ]"}')).toBe('{"a": "see https://x.y, “ok”, ]"}')
  })

  it('still reports a cut-off answer', () => {
    const cut = json.replace(/"([^"]*)"/g, '“$1”').slice(0, -20)
    expect(parsePlanSource(cut)).toEqual({ ok: false, errors: [{ code: 'incomplete', path: '' }] })
  })
})

describe('fixPlanAnswer', () => {
  it('reads numbers written as text, with their unit', () => {
    const { source, fixes } = parsed(
      withBlock({ sets: '3', seconds: '30 s', weightKg: '22,5 kg', restSeconds: '90s' }),
    )

    expect(source.routines[0]?.blocks[0]).toMatchObject({
      sets: 3,
      seconds: 30,
      weightKg: 22.5,
      restSeconds: 90,
    })
    expect(fixes).toEqual([])
  })

  it('takes the low end of a range and says so', () => {
    const { source, fixes } = parsed(withBlock({ sets: 3, reps: '8–10' }))

    expect(source.routines[0]?.blocks[0]).toMatchObject({ reps: 8 })
    expect(fixes).toEqual([{ path: 'routines[0].blocks[0].reps', from: '8–10', to: 8 }])
  })

  it('reads the new time fields, warm-ups and ladder schemes written as text', () => {
    const exercises = [{ exercise: 'burpee' }]
    const { source, fixes } = parsed(
      JSON.stringify({
        ...plan,
        routines: [
          {
            name: 'Full body A',
            blocks: [
              { kind: 'emom', rounds: '10 rounds', everySeconds: '60 s', exercises },
              { kind: 'forTime', rounds: 3, timeCapSeconds: '600s', exercises },
              { kind: 'forTime', rounds: 3, timeCapSeconds: null, exercises },
              { kind: 'ladder', scheme: ['21', '15 reps', 9], exercises },
              { kind: 'ladder', scheme: '21-15-9', exercises },
              { kind: 'ladder', scheme: ['8-10', '6'], exercises },
              {
                kind: 'sets',
                exercise: 'deadlift',
                sets: 3,
                warmup: [{ reps: '5', weightKg: '40 kg' }],
              },
            ],
          },
        ],
      }),
    )

    expect(source.routines[0]?.blocks).toMatchObject([
      { rounds: 10, everySeconds: 60 },
      { timeCapSeconds: 600 },
      { timeCapSeconds: undefined },
      { scheme: [21, 15, 9] },
      { scheme: [21, 15, 9] },
      { scheme: [8, 6] },
      { warmup: [{ reps: 5, weightKg: 40 }] },
    ])
    expect(fixes).toEqual([{ path: 'routines[0].blocks[5].scheme[0]', from: '8-10', to: 8 }])
  })

  it.each([{ reps: 'AMRAP' }, { reps: '10-8' }, { seconds: '5 min' }, { meters: '1,000' }])(
    'does not guess %o',
    (target) => {
      expect(parsePlanSource(withBlock({ sets: 3, ...target })).ok).toBe(false)
    },
  )

  it('ignores empty fields and unused metrics', () => {
    const { source } = parsed(
      withBlock({ sets: 3, reps: 0, seconds: 30, weightKg: null, restSeconds: null }),
    )
    expect(source.routines[0]?.blocks[0]).toMatchObject({ seconds: 30 })
    expect(source.routines[0]?.blocks[0]).toHaveProperty('reps', undefined)
  })

  it('gives a timed block its time when every exercise has its own, and only then', () => {
    const timed = (...times: (number | undefined)[]) =>
      fixPlanAnswer({
        blocks: [
          {
            format: 'timed',
            rounds: 1,
            exercises: times.map((workSeconds) => ({ exercise: 'plank', workSeconds })),
          },
        ],
      })
    expect(timed(60, 45)).toMatchObject({ value: { blocks: [{ workSeconds: 60 }] }, fixes: [] })
    expect(timed(60, undefined)).not.toMatchObject({ value: { blocks: [{ workSeconds: 60 }] } })
  })

  it('reads a day without a routine as rest, and a missing version or list as the only one', () => {
    const { value } = fixPlanAnswer({
      name: 'Library only',
      days: [{ weekday: 1, library: 'full-body-a', routine: null }, { weekday: 2 }],
    })

    expect(value).toEqual({
      planSourceVersion: 1,
      name: 'Library only',
      days: [
        { weekday: 1, library: 'full-body-a' },
        { weekday: 2, routine: null },
      ],
      routines: [],
    })
  })
})

describe('a prompt pasted as the answer', () => {
  const brief = buildPlanBrief({
    goal: 'Hyrox',
    timesPerWeek: 3,
    sessionMinutes: 45,
    experience: 'beginner',
    easeOn: [],
    notes: '',
    outputLanguage: 'en',
    equipment: [],
  })
  const promptPasted = { ok: false, errors: [{ code: 'promptPasted', path: '' }] }

  it('never imports the example plan of a prompt', () => {
    expect(parsePlanSource(brief)).toEqual(promptPasted)
    expect(parsePlanSource(brief.replaceAll('\n', '\r\n'))).toEqual(promptPasted)
    expect(parsePlanSource(buildRepairPrompt([], json))).toEqual(promptPasted)
  })

  it('finds the newest plan in a whole copied chat', () => {
    expect(parsed(`${brief}\n\nHere you go:\n${json}`).source.name).toBe('Fuerza')

    const newer = json.replace('Fuerza', 'Fuerza 2')
    expect(parsed(`${json}\nShorter?\n${newer}`).source.name).toBe('Fuerza 2')
    expect(
      parsed(`\`\`\`json\n${json}\n\`\`\`\nShorter?\n\`\`\`json\n${newer}\n\`\`\``).source.name,
    ).toBe('Fuerza 2')
  })
})

describe('exercise names', () => {
  it.each([
    ['Burpees', 'burpee'],
    ['Push ups', 'push-up'],
    ['Pushups', 'push-up'],
    ['Hip thrusts', 'hip-thrust'],
    ['Goblet squats', 'goblet-squat'],
  ])('matches %s', (query, id) => {
    expect(resolveCatalogExercise(exerciseCatalog, query)).toMatchObject({
      kind: 'matched',
      entry: { id },
    })
  })

  it('chooses the same exercise, never a merely similar one', () => {
    const source: PlanSource = {
      planSourceVersion: 1,
      name: 'x',
      timesPerWeek: 1,
      days: [],
      routines: [
        {
          name: 'x',
          blocks: [
            { kind: 'sets', exercise: 'Barbell bench press', sets: 3 },
            { kind: 'sets', exercise: 'Dumbbell mystery press', sets: 3 },
            { kind: 'sets', exercise: 'deadlift', sets: 3 },
          ],
        },
      ],
    }

    expect(defaultExerciseChoices(source, exerciseCatalog)).toEqual({
      'Barbell bench press': 'bench-press',
      'Dumbbell mystery press': 'free',
    })
  })

  it('still tells every catalog name apart', () => {
    for (const entry of exerciseCatalog) {
      expect(resolveCatalogExercise(exerciseCatalog, entry.id)).toMatchObject({ entry })
    }
  })
})
