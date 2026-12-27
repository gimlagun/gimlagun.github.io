// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { defaultRoutines, createRoutineFromDefault } from '@/data/defaultRoutines'
import { exerciseCatalog } from '@/data/exercises'
import { blockKindIds, createEmomBlock, createLadderBlock, createSetsBlock } from './blocks'
import { blocksChanged } from './libraryVersion'
import { exportPlan, exportReview, exportRoutine, withoutUnchangedRoutines } from './planExport'
import { buildChangePrompt } from './planPrompt'
import { compilePlanSource, parsePlanSource, type PlanSource } from './planSource'
import { applyPlanSwaps } from './planSwaps'
import {
  catalogExerciseRef,
  createExercise,
  type Routine,
  type RoutineBlock,
  type RoutineInput,
} from './routines'

function routine(id: string, blocks: RoutineBlock[]): Routine {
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

const squats = createSetsBlock({
  exercise: createExercise({ ref: catalogExerciseRef('back-squat') }),
  sets: 5,
})

/** A routine through the answer of an AI that repeats it as it is. */
function roundTrip(original: RoutineInput): RoutineBlock[] {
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
const withoutIds = (blocks: RoutineBlock[]) =>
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

  it('covers every kind of block and warm-up sets', () => {
    const blocks = defaultRoutines.flatMap(
      (library) => createRoutineFromDefault(library, 'en').blocks,
    )

    expect(new Set(blocks.map(({ kind }) => kind))).toEqual(new Set(blockKindIds))
    expect(blocks.some((block) => block.kind === 'sets' && block.warmup.length > 0)).toBe(true)
  })

  it('gives the exercises of a ladder a target only when its unit is not the usual', () => {
    const exercise = (metric: 'reps' | 'calories') =>
      createExercise({
        ref: catalogExerciseRef('burpee'),
        target: { metric, value: 15, weightKg: null },
      })
    const ladder = createLadderBlock({ exercises: [exercise('reps'), exercise('calories')] })

    expect(exportRoutine(routine('a', [ladder])).blocks[0]).toEqual({
      kind: 'ladder',
      scheme: [21, 15, 9],
      exercises: [{ exercise: 'burpee' }, { exercise: 'burpee', calories: 15 }],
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
      [routine('a', [squats, createEmomBlock()]), routine('b', [])],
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
