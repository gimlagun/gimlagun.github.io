import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { historyCsv } from './historyCsv'
import type { LoggedResult } from './loggedResults'
import type { PerformedItem, WorkoutSession } from './routines'

function item(
  exerciseName: string,
  actual: Partial<PerformedItem['actual']>,
  rest: Partial<PerformedItem> = {},
): PerformedItem {
  return {
    blockId: 'b',
    exerciseName,
    catalogId: null,
    roundIndex: 0,
    setIndex: 0,
    side: null,
    target: { metric: 'reps', value: 8, weightKg: null, rpe: null },
    actual: { value: 8, weightKg: null, rpe: null, durationSeconds: null, ...actual },
    completedAt: '2026-03-02T18:00:00',
    confirmed: true,
    ...rest,
  }
}

function session(items: PerformedItem[], rest: Partial<WorkoutSession> = {}): WorkoutSession {
  return {
    id: 's',
    routineId: 'r',
    routineName: 'Legs',
    // No offset: local time, whatever the time zone of the machine.
    startedAt: '2026-03-02T17:30:00',
    finishedAt: '2026-03-02T18:05:00',
    durationSeconds: 2100,
    prescription: [],
    items,
    plan: null,
    notes: '',
    ...rest,
  }
}

const logged: LoggedResult = {
  id: 'l',
  exerciseName: 'Run',
  catalogId: null,
  metric: 'distance',
  sets: [{ value: 5000, weightKg: null }],
  performedAt: '2026-03-01T12:00:00',
  createdAt: '2026-03-03T12:00:00',
}

const lines = (csv: string) => csv.trimEnd().split('\r\n')
const rows = (items: PerformedItem[]) => lines(historyCsv([session(items)], [], 'kg')).slice(1)

afterEach(async () => {
  await i18n.changeLanguage('en')
})

describe('historyCsv', () => {
  it('writes one row per set, oldest first, with logged results', () => {
    const csv = historyCsv(
      [session([item('Squat', { weightKg: 62.5, rpe: 8 }), item('Squat', { value: 7 })])],
      [logged],
      'kg',
    )

    expect(lines(csv)).toEqual([
      'Date,Finished at,Workout,Plan,Exercise,Set,Side,Reps,Time (s),Distance (m),Calories,Weight (kg),Assistance (kg),RPE,Confirmed,Session note',
      '2026-03-01,,Logged by hand,,Run,1,,,,5000,,,,,Yes,',
      '2026-03-02,18:05,Legs,,Squat,1,,8,,,,62.5,,8,Yes,',
      '2026-03-02,18:05,Legs,,Squat,2,,7,,,,,,,Yes,',
    ])
  })

  it('counts the sets of each side and exercise apart', () => {
    const result = rows([
      item('Row', {}, { side: 'left' }),
      item('Row', {}, { side: 'right' }),
      item('Curl', {}),
      item('Row', {}, { side: 'left' }),
    ])

    expect(result.map((row) => row.split(',').slice(4, 7).join())).toEqual([
      'Row,1,Left',
      'Row,1,Right',
      'Curl,1,',
      'Row,2,Left',
    ])
  })

  it('says which sets nobody confirmed, and nothing for sessions from before', () => {
    const old = item('Squat', {}, { confirmed: undefined })
    const result = rows([item('Squat', {}, { confirmed: false }), old])

    expect(result.map((row) => row.split(',')[14])).toEqual(['No', ''])
  })

  it('puts the help of an assisted exercise in its own column', () => {
    const [row = ''] = rows([
      item('Assisted pull-up', { weightKg: 20 }, { catalogId: 'assisted-pull-up-machine' }),
    ])

    expect(row.split(',').slice(11, 13)).toEqual(['', '20'])
  })

  it('keeps the time of a timed distance', () => {
    const target = { metric: 'distance', value: 500, weightKg: null, rpe: null } as const
    const [row = ''] = rows([item('Rower', { value: 500, durationSeconds: 118 }, { target })])

    expect(row.split(',').slice(7, 11)).toEqual(['', '118', '500', ''])
  })

  it('quotes text and never lets it run as a formula', () => {
    const csv = historyCsv(
      [session([item('=1+1', {})], { routineName: 'Push, "heavy"', notes: 'Good\nday' })],
      [],
      'kg',
    )

    expect(csv).toContain('"Push, ""heavy""",,\'=1+1,1')
    expect(csv).toContain(',"Good\nday"\r\n')
  })

  it('converts to pounds', () => {
    const csv = historyCsv([session([item('Squat', { weightKg: 100 })])], [], 'lb')

    expect(csv).toContain('Weight (lb)')
    expect(csv).toContain(',220.5,')
  })

  it.each(['es', 'eu'])('uses semicolons and decimal commas in %s', async (language) => {
    await i18n.changeLanguage(language)
    const csv = historyCsv([session([item('Sentadilla', { weightKg: 62.5 })])], [], 'kg')

    expect(lines(csv)[1]).toMatch(/^2026-03-02;18:05;Legs;;Sentadilla;1;;8;;;;62,5;;;(Sí|Bai);$/)
  })
})
