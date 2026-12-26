// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { defaultRoutines, createRoutineFromDefault } from '@/data/defaultRoutines'
import { exerciseCatalog } from '@/data/exercises'
import { createEmomBlock, createSetsBlock } from './blocks'
import { exportPlan, exportReview, exportRoutine, withoutUnchangedRoutines } from './planExport'
import { buildChangePrompt } from './planPrompt'
import { compilePlanSource, parsePlanSource, type PlanSource } from './planSource'
import { applyPlanSwaps } from './planSwaps'
import { catalogExerciseRef, createExercise, type Routine, type RoutineBlock } from './routines'

function routine(id: string, blocks: RoutineBlock[]): Routine {
  return {
    id,
    name: `Routine ${id}`,
    description: '',
    blocks,
    libraryId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const squats = createSetsBlock({
  exercise: createExercise({ ref: catalogExerciseRef('back-squat') }),
  sets: 5,
})

/** What a workout does, without the ids, which are new every time. */
const work = (blocks: RoutineBlock[]) =>
  JSON.parse(
    JSON.stringify(blocks, (key, value: unknown) =>
      ['id', 'warmup', 'catalogId', 'name'].includes(key) ? undefined : value,
    ),
  ) as unknown

describe('exportRoutine', () => {
  it('survives the way to the AI and back for every library routine it can hold', () => {
    let checked = 0
    for (const library of defaultRoutines) {
      const original = createRoutineFromDefault(library, 'en')
      const exported = exportRoutine(original)
      if (!exported) {
        continue
      }

      const text = JSON.stringify({
        planSourceVersion: 1,
        name: 'x',
        days: [{ weekday: 1, routine: exported.name }],
        routines: [exported],
      })
      const parsed = parsePlanSource(text)
      if (!parsed.ok) {
        throw new Error(`${library.id}: ${JSON.stringify(parsed.errors)}`)
      }
      const compiled = compilePlanSource(parsed.source, {
        catalog: exerciseCatalog,
        existingRoutines: [],
        today: '2026-01-05',
      })
      const timed = original.blocks.every(
        (block) =>
          (block.kind !== 'sets' || block.setDurationSeconds !== null) &&
          (block.kind !== 'circuit' || block.roundDurationSeconds !== null),
      )
      // Blocks without a clock get one on import, like any plan from an AI.
      if (timed) {
        expect(work(compiled.routines[0]?.blocks ?? []), library.id).toEqual(work(original.blocks))
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(10)
  })
})

describe('exportPlan', () => {
  it('only names a routine the format cannot hold', () => {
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
      [routine('a', [squats]), routine('b', [createEmomBlock()])],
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
      [routine('a', [squats]), routine('b', [squats]), routine('c', [createEmomBlock()])],
    )
    const text = JSON.stringify(current).replace(/("name":"Routine b".*?"sets":)5/, '$13')
    const parsed = parsePlanSource(text, { existingRoutineNames: ['Routine c'] })
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors))

    const answer = withoutUnchangedRoutines(parsed.source, current)
    expect(answer.routines.map(({ name }) => name)).toEqual(['Routine b'])
  })
})

describe('exportReview', () => {
  const library = defaultRoutines.find((entry) =>
    exportRoutine(createRoutineFromDefault(entry, 'en')),
  )
  if (!library) throw new Error('expected a library routine the format can hold')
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

    expect(review.days[1]).toEqual({ weekday: 3, routine: library.name.en })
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
    expect(parsePlanSource(prompt)).toEqual({
      ok: false,
      errors: [{ code: 'promptPasted', path: '' }],
    })
  })
})
