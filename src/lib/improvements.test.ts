import { describe, expect, it } from 'vitest'
import { sessionImprovements, type EarlierResults } from './improvements'
import type { Metric, PerformedItem, Side, WorkoutSession } from './routines'

type SetOptions = {
  id?: string
  metric?: Metric
  confirmed?: boolean | undefined
  side?: Side
  block?: string
}

function sets(
  values: (number | null)[],
  weightKg: number | null = null,
  options: SetOptions = {},
): PerformedItem[] {
  const { id = 'back-squat', metric = 'reps', side = null, block = 'b' } = options
  return values.map((value, index) => ({
    blockId: block,
    exerciseName: id,
    catalogId: id,
    roundIndex: index,
    setIndex: index,
    side,
    target: { metric, value: 10, weightKg, rpe: null },
    actual: { value, weightKg, rpe: null, durationSeconds: null },
    completedAt: '2026-01-01T10:00:00.000Z',
    ...('confirmed' in options
      ? options.confirmed === undefined
        ? {}
        : { confirmed: options.confirmed }
      : { confirmed: true }),
  }))
}

const today = (...items: PerformedItem[][]): WorkoutSession => ({
  id: 's',
  routineId: 'r',
  routineName: 'Routine',
  startedAt: '2026-02-01T10:00:00.000Z',
  finishedAt: '2026-02-01T11:00:00.000Z',
  durationSeconds: 3600,
  prescription: [],
  items: items.flat(),
  plan: null,
  notes: '',
})

const before = (day: number, items: PerformedItem[], routineId = 'r'): EarlierResults => ({
  finishedAt: `2026-01-${String(day).padStart(2, '0')}T10:00:00.000Z`,
  items,
  routineId,
})

describe('sessionImprovements', () => {
  it('says nothing the first time, or when the session went worse', () => {
    expect(sessionImprovements(today(sets([10, 10], 60)), [])).toEqual([])
    const last = [before(1, sets([10, 10], 60))]
    expect(sessionImprovements(today(sets([10, 8], 60)), last)).toEqual([])
    expect(sessionImprovements(today(sets([10, 10], 60)), last)).toEqual([])
    expect(sessionImprovements(today(sets([12, 12], 50)), last)).toEqual([])
  })

  it('compares the weight, and then the reps, with the last time', () => {
    const last = [before(1, sets([10, 10], 60))]
    expect(sessionImprovements(today(sets([8, 8], 62.5)), last)).toMatchObject([
      { kind: 'weight', weightKg: 62.5, changeKg: 2.5 },
    ])
    expect(sessionImprovements(today(sets([11, 12], 60)), last)).toMatchObject([
      { kind: 'amount', metric: 'reps', change: 3, weightKg: 60, perSide: false },
    ])
  })

  it('takes the most recent session as the last time, in any order', () => {
    const past = [before(9, sets([10], 70)), before(2, sets([10], 50))]
    expect(sessionImprovements(today(sets([10], 60)), past)).toEqual([])
    expect(sessionImprovements(today(sets([10], 60)), past.reverse())).toEqual([])
  })

  it('counts only confirmed sets', () => {
    const last = [before(1, sets([10, 10], 60))]
    expect(sessionImprovements(today(sets([10, 10], 70, { confirmed: false })), last)).toEqual([])
    for (const confirmed of [false, undefined]) {
      const doubtful = [before(5, sets([10, 10], 60, { confirmed })), before(1, sets([10, 10], 50))]
      expect(sessionImprovements(today(sets([12, 12], 60)), doubtful.slice(0, 1))).toEqual([])
      // The time before that one is not the last time either.
      expect(sessionImprovements(today(sets([10, 10], 55)), doubtful)).toEqual([])
    }
  })

  it('names a record from the third time on, over sets nobody confirmed too', () => {
    const past = [before(5, sets([10], 60)), before(1, sets([6], 65, { confirmed: false }))]
    expect(sessionImprovements(today(sets([5], 70)), past)).toMatchObject([
      { kind: 'recordWeight', weightKg: 70 },
    ])
    expect(sessionImprovements(today(sets([5], 62.5)), past)).toMatchObject([{ kind: 'weight' }])
    expect(sessionImprovements(today(sets([9], 65)), past)).toMatchObject([
      { kind: 'recordMax', weightKg: 84.5 },
    ])
  })

  it('estimates no maximum from long sets, nor a record over them', () => {
    const short = [before(5, sets([10], 60)), before(1, sets([10], 60))]
    expect(sessionImprovements(today(sets([15], 60)), short)).toMatchObject([{ kind: 'amount' }])
    const long = [before(5, sets([15], 60)), before(1, sets([15], 60))]
    expect(sessionImprovements(today(sets([8], 60)), long)).toEqual([])
  })

  it('treats less help as better', () => {
    const id = 'assisted-pull-up-machine'
    const past = [before(5, sets([8], 20, { id })), before(1, sets([8], 15, { id }))]
    expect(sessionImprovements(today(sets([6], 17.5, { id })), past)).toMatchObject([
      { kind: 'help', weightKg: 17.5, changeKg: 2.5 },
    ])
    expect(sessionImprovements(today(sets([6], 10, { id })), past)).toMatchObject([
      { kind: 'recordHelp', weightKg: 10 },
    ])
    expect(sessionImprovements(today(sets([8], 25, { id })), past)).toEqual([])
    expect(sessionImprovements(today(sets([0], 10, { id })), past)).toEqual([])
  })

  it('compares holds and reps without a weight', () => {
    const plank = { id: 'plank', metric: 'time' as const }
    const past = [before(5, sets([30, 30], null, plank)), before(1, sets([40], null, plank))]
    expect(sessionImprovements(today(sets([35, 35], null, plank)), past)).toMatchObject([
      { kind: 'amount', metric: 'time', change: 10, weightKg: null },
    ])
    expect(sessionImprovements(today(sets([45, 30], null, plank)), past)).toMatchObject([
      { kind: 'recordAmount', amount: 45 },
    ])
  })

  it('takes the weaker side', () => {
    const both = (left: number, right: number) => [
      ...sets([left], 20, { side: 'left' }),
      ...sets([right], 20, { side: 'right' }),
    ]
    const last = [before(1, both(10, 8))]
    expect(sessionImprovements(today(both(12, 8)), last)).toEqual([])
    expect(sessionImprovements(today(both(10, 10)), last)).toMatchObject([
      { kind: 'amount', change: 2, perSide: true },
    ])
    expect(sessionImprovements(today(sets([12], 20, { side: 'left' })), last)).toEqual([])
  })

  it('takes more sets as better only in the same block', () => {
    const now = today(sets([10, 10, 10], 60))
    expect(sessionImprovements(now, [before(1, sets([10, 10], 60))])).toMatchObject([
      { kind: 'amount', change: 10 },
    ])
    expect(sessionImprovements(now, [before(1, sets([10, 10], 60), 'other')])).toEqual([])
    expect(sessionImprovements(now, [before(1, sets([10, 10], 60, { block: 'other' }))])).toEqual(
      [],
    )
  })

  it('leaves out stretches, cardio, and more reps of fast work', () => {
    const past = (id: string) => [
      before(5, sets([5], null, { id })),
      before(1, sets([5], null, { id })),
    ]
    for (const id of ['squat-jump', 'rowing', 'wall-chest-stretch']) {
      expect(sessionImprovements(today(sets([9], null, { id })), past(id))).toEqual([])
    }
  })

  it('does not compare different metrics or a weight with none', () => {
    const last = [before(1, sets([10], null))]
    expect(sessionImprovements(today(sets([10], 20)), last)).toEqual([])
    expect(sessionImprovements(today(sets([40], null, { metric: 'time' })), last)).toEqual([])
  })

  it('shows three at most, records first and then weight', () => {
    const id = (name: string) => ({ id: name, block: name })
    const past = [
      ...sets([10], 60, id('a')),
      ...sets([10], 60, id('b')),
      ...sets([10], 60, id('c')),
      ...sets([10], 60, id('d')),
    ]
    const now = today(
      sets([11], 60, id('a')),
      sets([12], 60, id('b')),
      sets([10], 65, id('c')),
      sets([10], 70, id('d')),
    )
    const older = before(1, sets([10], 60, id('d')))
    expect(
      sessionImprovements(now, [before(5, past), older]).map(({ key, kind }) => [key, kind]),
    ).toEqual([
      ['d', 'recordWeight'],
      ['c', 'weight'],
      ['a', 'amount'],
    ])
  })
})
