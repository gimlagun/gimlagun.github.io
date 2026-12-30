// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { defaultRoutines, createRoutineFromDefault } from '@/data/defaultRoutines'
import { exerciseCatalog } from '@/data/exercises'
import type { Block } from './blockModel'
import {
  createBlock,
  createExercise,
  createFormat,
  createTarget,
  formatKinds,
} from './blockHelpers'
import { blocksChanged } from './libraryVersion'
import { exportPlan, exportReview, exportRoutine, withoutUnchangedRoutines } from './planExport'
import { buildChangePrompt } from './planPrompt'
import { compilePlanSource, parsePlanSource, type PlanSource } from './planSource'
import { applyPlanSwaps } from './planSwaps'
import { catalogExerciseRef, type Routine, type RoutineInput } from './routines'

function routine(id: string, blocks: Block[]): Routine {
  return {
    id,
    name: `Routine ${id}`,
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const squats = createBlock(
  { kind: 'untilDone', rounds: 5, restBetweenExercises: 0, restBetweenRounds: 90 },
  { exercises: [createExercise({ ref: catalogExerciseRef('back-squat') })] },
)

/** A routine through the answer of an AI that repeats it as it is. */
function roundTrip(original: RoutineInput): Block[] {
  const exported = exportRoutine(original)
  const parsed = parsePlanSource(
    JSON.stringify({
      planSourceVersion: 1,
      name: 'x',
      days: [{ weekday: 1, routine: exported.name }],
      routines: [exported],
    }),
  )
  if (!parsed.ok) {
    throw new Error(`${original.name}: ${JSON.stringify(parsed.errors)}`)
  }

  const compiled = compilePlanSource(parsed.source, {
    catalog: exerciseCatalog,
    existingRoutines: [],
    today: '2026-01-05',
  })
  return compiled.routines[0]?.blocks ?? []
}

/** Every value but the ids, which are new every time: weights and interval names count too. */
const withoutIds = (blocks: Block[]) =>
  JSON.parse(
    JSON.stringify(blocks, (key, value: unknown) => (key === 'id' ? undefined : value)),
  ) as unknown

describe('exportRoutine', () => {
  it.each(defaultRoutines.map((library) => [library.id, library] as const))(
    'survives the way to the AI and back: %s',
    (_, library) => {
      const original = createRoutineFromDefault(library, 'en')
      const blocks = roundTrip(original)

      expect(blocksChanged(blocks, original.blocks)).toBe(false)
      expect(withoutIds(blocks)).toEqual(withoutIds(original.blocks))
    },
  )

  it('keeps the note and the effort of an exercise, and drops the ones that make no sense', () => {
    const block = createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      {
        exercises: [
          createExercise({
            ref: catalogExerciseRef('back-squat'),
            note: '3 s down',
            targets: [createTarget({ value: 5, rpe: 8 })],
          }),
        ],
      },
    )
    const exported = exportRoutine(routine('a', [block]))
    expect(exported.blocks[0]).toMatchObject({ note: '3 s down', rpe: 8 })
    expect(roundTrip(routine('a', [block]))[0]?.exercises[0]).toMatchObject({
      note: '3 s down',
      targets: [{ value: 5, rpe: 8 }],
    })

    const odd = { kind: 'sets', exercise: 'back-squat', sets: 3, rpe: 40, note: 7 }
    const parsed = parsePlanSource(
      JSON.stringify({
        planSourceVersion: 1,
        name: 'x',
        days: [{ weekday: 1, routine: 'a' }],
        routines: [{ name: 'a', blocks: [odd] }],
      }),
    )
    expect(parsed.ok && parsed.source.routines[0]?.blocks[0]).not.toHaveProperty('rpe')
  })

  it('covers every kind of block and warm-up sets', () => {
    const blocks = defaultRoutines.flatMap(
      (library) => createRoutineFromDefault(library, 'en').blocks,
    )

    expect(new Set(blocks.map(({ format }) => format.kind))).toEqual(new Set(formatKinds))
    expect(blocks.some(({ exercises }) => exercises.some(({ warmup }) => warmup.length > 0))).toBe(
      true,
    )
  })

  it('gives the exercises of a ladder a target only when its unit is not the usual', () => {
    const exercise = (metric: 'reps' | 'calories') =>
      createExercise({
        ref: catalogExerciseRef('burpee'),
        targets: [21, 15, 9].map((value) => createTarget({ metric, value })),
      })
    const ladder = createBlock(
      { kind: 'forTime', rounds: 3, capSeconds: null },
      { exercises: [exercise('reps'), exercise('calories')] },
    )

    expect(exportRoutine(routine('a', [ladder])).blocks[0]).toEqual({
      kind: 'ladder',
      scheme: [21, 15, 9],
      exercises: [{ exercise: 'burpee' }, { exercise: 'burpee', calories: 21 }],
    })
  })

  it('is no ladder when the exercises climb different amounts', () => {
    const exercise = (values: number[]) =>
      createExercise({
        ref: catalogExerciseRef('burpee'),
        targets: values.map((value) => createTarget({ value })),
      })
    const block = createBlock(
      { kind: 'forTime', rounds: 3, capSeconds: null },
      { exercises: [exercise([21, 15, 9]), exercise([10, 8, 6])] },
    )

    expect(exportRoutine(routine('a', [block])).blocks[0]).toMatchObject({
      kind: 'forTime',
      exercises: [{ reps: 21 }, { reps: 10 }],
    })
  })
})

describe('exportPlan', () => {
  it('writes each routine once and only names one without blocks', () => {
    const source = exportPlan(
      {
        name: 'Mine',
        description: '',
        days: [
          { weekday: 1, routineId: 'a' },
          { weekday: 2, routineId: null },
          { weekday: 3, routineId: 'b' },
          { weekday: 5, routineId: 'a' },
        ],
      },
      [routine('a', [squats, createBlock(createFormat('every'))]), routine('b', [])],
    )

    expect(source.days).toEqual([
      { weekday: 1, routine: 'Routine a' },
      { weekday: 3, routine: 'Routine b' },
      { weekday: 5, routine: 'Routine a' },
    ])
    expect(source.routines.map(({ name }) => name)).toEqual(['Routine a'])
  })
})

describe('withoutUnchangedRoutines', () => {
  it('drops the routines an answer repeats and keeps the changed ones', () => {
    const current = exportPlan(
      {
        name: 'Mine',
        description: '',
        days: [
          { weekday: 1, routineId: 'a' },
          { weekday: 3, routineId: 'b' },
          { weekday: 4, routineId: 'c' },
        ],
      },
      [routine('a', [squats]), routine('b', [squats]), routine('c', [])],
    )
    const text = JSON.stringify(current).replace(/("name":"Routine b".*?"sets":)5/, '$13')
    const parsed = parsePlanSource(text, { existingRoutineNames: ['Routine c'] })
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors))

    const answer = withoutUnchangedRoutines(parsed.source, current)
    expect(answer.routines.map(({ name }) => name)).toEqual(['Routine b'])
  })
})

describe('exportReview', () => {
  const library = defaultRoutines.find((entry) => entry.id === 'full-body-a')
  if (!library) throw new Error('expected the library routine')
  const source: PlanSource = {
    planSourceVersion: 1,
    name: 'Mixed',
    days: [
      { weekday: 1, routine: 'New' },
      { weekday: 3, library: library.id },
    ],
    routines: [{ name: 'New', blocks: [{ kind: 'sets', exercise: 'deadlift', sets: 5, reps: 5 }] }],
  }
  const compiled = compilePlanSource(source, {
    catalog: exerciseCatalog,
    existingRoutines: [],
    today: '2026-01-05',
    language: 'en',
  })

  it("holds the user's edits and leaves an untouched library day alone", () => {
    const swaps = { 'routine:New': [{ blockIndex: 0, sets: 3 }] }
    const review = exportReview(source, applyPlanSwaps(compiled, source, swaps, []), swaps)

    expect(review.days).toEqual(source.days)
    expect(review.routines).toHaveLength(1)
    expect(review.routines[0]?.blocks[0]).toMatchObject({ exercise: 'deadlift', sets: 3, reps: 5 })
  })

  it('writes out a library day the user edited', () => {
    const swaps = { [`library:${library.id}`]: [{ blockIndex: 0, sets: 2 }] }
    const review = exportReview(source, applyPlanSwaps(compiled, source, swaps, []), swaps)

    expect(review.days[1]).toEqual({ weekday: 3, routine: `${library.name.en} 2` })
    expect(review.routines).toHaveLength(2)
  })
})

describe('buildChangePrompt', () => {
  it('is recognized when it is pasted instead of the answer', () => {
    const plan = exportPlan(
      { name: 'Mine', description: '', days: [{ weekday: 1, routineId: 'a' }] },
      [routine('a', [squats])],
    )
    const prompt = buildChangePrompt(
      {
        goal: '',
        weekdays: [1],
        sessionMinutes: 45,
        equipment: [],
        experience: 'beginner',
        notes: '',
        outputLanguage: 'en',
      },
      { request: 'Shorter', plan, saved: true },
    )

    expect(prompt).toContain('Shorter')
    expect(prompt).toContain('back-squat')
    expect(prompt).toContain('hold the work and the rest after it together')
    expect(parsePlanSource(prompt)).toEqual({
      ok: false,
      errors: [{ code: 'promptPasted', path: '' }],
    })
  })
})
