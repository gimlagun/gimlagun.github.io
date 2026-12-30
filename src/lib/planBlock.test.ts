// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { compilePlanSource, parsePlanSource } from './planSource'

function parse(block: Record<string, unknown>) {
  return parsePlanSource(
    JSON.stringify({
      planSourceVersion: 2,
      name: 'x',
      days: [{ weekday: 1, routine: 'a' }],
      routines: [{ name: 'a', blocks: [block] }],
    }),
  )
}

function build(block: Record<string, unknown>) {
  const parsed = parse(block)
  if (!parsed.ok) {
    throw new Error(JSON.stringify(parsed.errors))
  }
  const built = compilePlanSource(parsed.source, {
    catalog: exerciseCatalog,
    existingRoutines: [],
    today: '2026-01-05',
  }).routines[0]?.blocks[0]
  if (!built) {
    throw new Error('expected a block')
  }
  return { block: built, fixes: parsed.fixes }
}

const sets = (exercise: Record<string, unknown>, block: Record<string, unknown> = {}) => ({
  format: 'untilDone',
  rounds: 3,
  exercises: [{ exercise: 'back-squat', ...exercise }],
  ...block,
})

const values = (exercise: Record<string, unknown>) =>
  build(sets(exercise)).block.exercises[0]?.targets.map(({ value }) => value)

describe('amounts of version 2', () => {
  it.each([
    [8, [8]],
    ['8 reps', [8]],
    ['8-10', [{ min: 8, max: 10 }]],
    ['8 – 10 reps', [{ min: 8, max: 10 }]],
    ['8+', [{ min: 8, max: null }]],
    ['max', [null]],
    ['AMRAP', [null]],
    ['10 per side', [10]],
    ['10/leg', [10]],
    [
      [12, '8-10', 'max'],
      [12, { min: 8, max: 10 }, null],
    ],
    ['21-15-9', [21, 15, 9]],
    [[5, 5, 5], [5]],
    [[5], [5]],
  ])('reads %j', (reps, expected) => {
    expect(values({ reps })).toEqual(expected)
  })

  it('keeps a range without a word about it', () => {
    expect(build(sets({ reps: '8-10' })).fixes).toEqual([])
  })

  it.each([
    { reps: '10-8' },
    { reps: 'some' },
    { reps: [10, 8] },
    { reps: [10, 8, null] },
    { reps: 10, seconds: 30 },
    { weightKg: 5000 },
    { weightKg: [60, 70] },
  ])('refuses %j', (exercise) => {
    expect(parse(sets(exercise)).ok).toBe(false)
  })

  it('says how many values a list needs', () => {
    expect(parse(sets({ reps: [10, 8] }))).toEqual({
      ok: false,
      errors: [
        {
          code: 'invalidField',
          path: 'routines[0].blocks[0].exercises[0].reps',
          detail: '2 values for 3 rounds',
        },
      ],
    })
  })

  it('takes a weight and an effort per round, with gaps', () => {
    const { block } = build(sets({ reps: 5, weightKg: [60, null, '70 kg'], rpe: [7, 8, 9] }))
    expect(block.exercises[0]?.targets).toMatchObject([
      { value: 5, weightKg: 60, rpe: 7 },
      { value: 5, weightKg: null, rpe: 8 },
      { value: 5, weightKg: 70, rpe: 9 },
    ])
  })
})

describe('blocks of version 2', () => {
  it('counts the rounds from a list when they are missing', () => {
    expect(build(sets({ reps: [5, 3, 1] }, { rounds: undefined })).block.format).toMatchObject({
      rounds: 3,
    })
    expect(parse(sets({}, { rounds: undefined })).ok).toBe(false)
  })

  it('sizes the window of every from its rest, for the longest round', () => {
    const every = (block: Record<string, unknown>) =>
      build({
        format: 'every',
        rounds: 2,
        exercises: [{ exercise: 'back-squat', reps: ['8-10', 5] }],
        ...block,
      }).block.format

    // 10 reps of 4 s and 90 s of rest, up to the next 15 s.
    expect(every({ restSeconds: 90 })).toMatchObject({ seconds: 135, per: 'round' })
    expect(every({ everySeconds: 120 })).toMatchObject({ seconds: 120 })
    const pair = [
      { exercise: 'back-squat', reps: 10 },
      { exercise: 'push-up', reps: 5 },
    ]
    expect(every({ restSeconds: 20, per: 'exercise', exercises: pair })).toMatchObject({
      seconds: 60,
      per: 'exercise',
    })
    expect(parse({ format: 'every', rounds: 2, exercises: pair }).ok).toBe(false)
  })

  it('reads the seconds of a timed station as its work time', () => {
    const { block } = build({
      format: 'timed',
      rounds: 2,
      workSeconds: 30,
      exercises: [
        { exercise: 'plank', seconds: 45 },
        { exercise: 'plank', seconds: 30 },
        { exercise: 'push-up' },
      ],
    })
    expect(block.exercises).toMatchObject([
      { workSeconds: 45, targets: [{ metric: 'time', value: null }] },
      { workSeconds: null },
      { workSeconds: null, targets: [{ metric: 'time', value: null }] },
    ])
  })

  it('takes the usual slips: a format under kind, a bare repeat, an activity by name', () => {
    const { block } = build({
      kind: 'timed',
      rounds: '4',
      workSeconds: '60 s',
      restSeconds: 60,
      repeat: 2,
      exercises: [{ name: 'Running' }],
    })
    expect(block).toMatchObject({
      format: { kind: 'timed', rounds: 4, workSeconds: 60 },
      repeat: { times: 2, restSeconds: 0 },
      exercises: [{ ref: { source: 'catalog', catalogId: 'running', name: null } }],
    })
  })

  it('refuses lists in an amrap and a format it does not know', () => {
    const exercises = [{ exercise: 'burpee', reps: [5, 6] }]
    expect(parse({ format: 'amrap', durationSeconds: 300, exercises }).ok).toBe(false)
    expect(parse({ format: 'tabata', rounds: 8, exercises }).ok).toBe(false)
  })

  it('reads a block of version 1 next to one of version 2', () => {
    expect(
      build({ kind: 'sets', exercise: 'deadlift', sets: 5, reps: 5 }).block.format,
    ).toMatchObject({ kind: 'every', rounds: 5 })
  })
})
