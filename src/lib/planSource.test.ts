// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { defaultRoutines } from '@/data/defaultRoutines'
import { exerciseCatalog, type CatalogExercise } from '@/data/exercises'
import { exerciseCatalogId } from './exerciseRef'
import {
  compilePlanSource,
  extractJsonObject,
  locatePlanError,
  parsePlanSource,
  resolveCatalogExercise,
  suggestCatalogExercises,
  type CompilePlanSourceOptions,
} from './planSource'

function at<T>(items: T[], index: number): T {
  const item = items[index]
  if (item === undefined) {
    throw new Error(`Expected an item at index ${index}`)
  }
  return item
}

const validSource = {
  planSourceVersion: 1,
  name: 'Upper / Lower',
  description: 'Two sessions a week.',
  days: [
    { weekday: 1, routine: 'Upper A' },
    { weekday: 3, routine: 'Lower A' },
  ],
  routines: [
    {
      name: 'Upper A',
      blocks: [
        { kind: 'sets', exercise: 'bench-press', sets: 3, reps: 8, weightKg: 60, restSeconds: 90 },
        {
          kind: 'circuit',
          rounds: 2,
          exercises: [
            { exercise: 'push-up', reps: 10 },
            { exercise: 'pull-up', reps: 6 },
          ],
        },
        { kind: 'interval', name: 'Bike', rounds: 4, workSeconds: 30, restSeconds: 60 },
      ],
    },
    {
      name: 'Lower A',
      blocks: [{ kind: 'sets', exercise: 'back-squat', sets: 3, reps: 5 }],
    },
  ],
}

function parsedSource(value: unknown, existingRoutineNames: string[] = []) {
  const result = parsePlanSource(JSON.stringify(value), { existingRoutineNames })
  if (!result.ok) {
    throw new Error(`Expected a valid source: ${JSON.stringify(result.errors)}`)
  }
  return result.source
}

function compile(value: unknown, options: Partial<CompilePlanSourceOptions> = {}) {
  return compilePlanSource(parsedSource(value), {
    catalog: exerciseCatalog,
    existingRoutines: [],
    today: '2026-01-05',
    ...options,
  })
}

function fakeExercise(id: string, name: string): CatalogExercise {
  return {
    id,
    category: 'back',
    metric: 'reps',
    defaultValue: 10,
    equipment: ['bodyweight'],
    pattern: 'v-pull',
    level: 1,
    name: { en: name, es: name, eu: name },
    description: { en: '', es: '', eu: '' },
    instructions: { steps: [] },
    muscles: { lats: 4 },
    sports: ['running'],
  }
}

function errorCodes(value: unknown, existingRoutineNames: string[] = []): string[] {
  const result = parsePlanSource(JSON.stringify(value), { existingRoutineNames })
  return result.ok ? [] : result.errors.map((error) => error.code)
}

describe('parsePlanSource', () => {
  it('reads bare JSON, fenced JSON and JSON inside prose', () => {
    const json = JSON.stringify(validSource)

    expect(parsePlanSource(json).ok).toBe(true)
    expect(parsePlanSource(`\`\`\`json\n${json}\n\`\`\``).ok).toBe(true)
    expect(parsePlanSource(`Here is your plan:\n${json}\nEnjoy!`).ok).toBe(true)
  })

  it('rejects text without a JSON object', () => {
    const result = parsePlanSource('no plan here')

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors[0]?.code).toBe('invalidJson')
    }
  })

  it('reports structural errors', () => {
    expect(errorCodes({ ...validSource, planSourceVersion: 2 })).toContain('invalidVersion')
    expect(
      errorCodes({
        ...validSource,
        days: [
          { weekday: 1, routine: 'Upper A' },
          { weekday: 1, routine: 'Lower A' },
        ],
      }),
    ).toContain('duplicateWeekday')
    expect(
      errorCodes({
        ...validSource,
        routines: [validSource.routines[0], { ...validSource.routines[1], name: 'upper a' }],
      }),
    ).toContain('duplicateRoutineName')
  })

  it('requires day routines to exist in the source or the user routines', () => {
    const unknownDay = {
      ...validSource,
      days: [{ weekday: 1, routine: 'Nope' }],
    }

    expect(errorCodes(unknownDay)).toContain('missingRoutine')
    expect(errorCodes(unknownDay, ['Nope'])).not.toContain('missingRoutine')
  })

  it('rejects an exercise with two metrics', () => {
    const source = {
      ...validSource,
      routines: [
        {
          name: 'Upper A',
          blocks: [{ kind: 'sets', exercise: 'bench-press', sets: 3, reps: 8, seconds: 30 }],
        },
      ],
      days: [{ weekday: 1, routine: 'Upper A' }],
    }

    expect(errorCodes(source)).toContain('conflictingMetric')
  })
})

describe('plan source limits and dates', () => {
  const withBlock = (block: Record<string, unknown>) => ({
    ...validSource,
    routines: [{ name: 'Upper A', blocks: [block] }],
    days: [{ weekday: 1, routine: 'Upper A' }],
  })

  it('refuses impossible start dates and accepts leap days', () => {
    expect(errorCodes({ ...validSource, startDate: '2026-13-01' })).toContain('invalidField')
    expect(errorCodes({ ...validSource, startDate: '2026-02-31' })).toContain('invalidField')
    expect(errorCodes({ ...validSource, startDate: '2028-02-29' })).toEqual([])
  })

  it('refuses values above the limits', () => {
    const tooLarge = [
      { kind: 'sets', exercise: 'push-up', sets: 5_000_000, reps: 10 },
      { kind: 'sets', exercise: 'push-up', sets: 3, reps: 1_000_000 },
      { kind: 'sets', exercise: 'plank', sets: 3, seconds: 90_000 },
      { kind: 'sets', exercise: 'push-up', sets: 3, reps: 10, restSeconds: 90_000 },
      { kind: 'sets', exercise: 'squat', sets: 3, reps: 10, weightKg: 5000 },
      { kind: 'circuit', rounds: 101, exercises: [{ exercise: 'push-up', reps: 10 }] },
      { kind: 'circuit', rounds: 3, exercises: [{ exercise: 'run', meters: 200_000 }] },
      { kind: 'interval', rounds: 200, workSeconds: 30 },
      { kind: 'interval', rounds: 5, workMeters: 200_000 },
      { kind: 'amrap', durationSeconds: 90_000, exercises: [{ exercise: 'push-up', reps: 5 }] },
      { kind: 'emom', rounds: 101, everySeconds: 60, exercises: [{ exercise: 'push-up' }] },
      { kind: 'emom', rounds: 5, everySeconds: 90_000, exercises: [{ exercise: 'push-up' }] },
      { kind: 'ladder', scheme: [200_000], exercises: [{ exercise: 'push-up' }] },
      { kind: 'ladder', scheme: Array(101).fill(1), exercises: [{ exercise: 'push-up' }] },
      { kind: 'forTime', rounds: 101, exercises: [{ exercise: 'push-up' }] },
      { kind: 'forTime', rounds: 1, timeCapSeconds: 90_000, exercises: [{ exercise: 'push-up' }] },
      { kind: 'sets', exercise: 'deadlift', sets: 3, warmup: [{ reps: 200_000 }] },
      { kind: 'sets', exercise: 'deadlift', sets: 3, warmup: [{ reps: 5, weightKg: 5000 }] },
    ]

    for (const block of tooLarge) {
      expect(errorCodes(withBlock(block)), JSON.stringify(block)).toContain('invalidField')
    }
    expect(
      errorCodes(withBlock({ kind: 'sets', exercise: 'push-up', sets: 100, reps: 100_000 })),
    ).toEqual([])
  })

  it('prefers the object with planSourceVersion over an earlier example', () => {
    const json = JSON.stringify(validSource)
    const answer = `Format example: {"a": 1}\n\`\`\`json\n{"b": 2}\n\`\`\`\nYour plan: ${json}`

    expect(parsePlanSource(answer).ok).toBe(true)
    expect(extractJsonObject('Only {"a": 1} here')).toEqual({ a: 1 })
  })
})

describe('resolveCatalogExercise', () => {
  it('matches by id and by a name in any locale', () => {
    expect(resolveCatalogExercise(exerciseCatalog, 'bench-press')).toMatchObject({
      kind: 'matched',
      entry: { id: 'bench-press' },
    })
    expect(resolveCatalogExercise(exerciseCatalog, 'Press de banca')).toMatchObject({
      kind: 'matched',
      entry: { id: 'bench-press' },
    })
    expect(resolveCatalogExercise(exerciseCatalog, 'Bankuko press-a')).toMatchObject({
      kind: 'matched',
      entry: { id: 'bench-press' },
    })
  })

  it('reports ambiguity instead of picking the first match', () => {
    const resolution = resolveCatalogExercise(
      [fakeExercise('row-a', 'Row'), fakeExercise('row-b', 'Row')],
      'row',
    )

    expect(resolution.kind).toBe('ambiguous')
    if (resolution.kind === 'ambiguous') {
      expect(resolution.candidates.map((entry) => entry.id)).toEqual(['row-a', 'row-b'])
    }
  })

  it('reports unknown queries and suggests close names', () => {
    expect(resolveCatalogExercise(exerciseCatalog, 'Mystery press').kind).toBe('unknown')
    expect(
      suggestCatalogExercises(exerciseCatalog, 'bench press').map((entry) => entry.id),
    ).toContain('bench-press')
  })
})

describe('library days', () => {
  const librarySource = {
    planSourceVersion: 1,
    name: 'Library plan',
    days: [
      { weekday: 1, library: 'full-body-a' },
      { weekday: 4, library: 'full-body-a' },
      { weekday: 6, library: 'bodyweight-basics' },
    ],
    routines: [],
  }

  it('accepts a plan made only of library days', () => {
    const result = parsePlanSource(JSON.stringify(librarySource))

    expect(result.ok).toBe(true)
  })

  it('rejects an unknown library id with suggestions', () => {
    const result = parsePlanSource(
      JSON.stringify({
        ...librarySource,
        days: [{ weekday: 1, library: 'full-body' }],
      }),
    )

    expect(result.ok).toBe(false)
    if (!result.ok) {
      const error = result.errors.find((entry) => entry.code === 'unknownLibraryRoutine')
      expect(error?.path).toBe('days[0].library')
      expect(error?.detail).toContain('full-body-a')
    }
  })

  it('rejects a day with both a routine and a library id', () => {
    expect(
      errorCodes({
        ...librarySource,
        days: [{ weekday: 1, routine: 'Upper A', library: 'full-body-a' }],
      }),
    ).toContain('invalidField')
  })

  it('creates one routine per library id, even on several days', () => {
    const compiled = compile(librarySource, { language: 'en' })

    expect(compiled.routines.map((routine) => routine.name)).toEqual([
      'Full body A',
      'Bodyweight basics',
    ])
    expect(compiled.routines.map((routine) => routine.libraryRoutineId)).toEqual([
      'full-body-a',
      'bodyweight-basics',
    ])
    expect(compiled.days).toEqual([
      { weekday: 1, routineName: 'Full body A' },
      { weekday: 4, routineName: 'Full body A' },
      { weekday: 6, routineName: 'Bodyweight basics' },
    ])
  })

  it('reuses the user copy with the same library id, even when renamed', () => {
    const compiled = compile(librarySource, {
      language: 'en',
      existingRoutines: [
        { id: 'mine', name: 'Mi cuerpo completo', libraryRoutineId: 'full-body-a' },
      ],
    })

    expect(compiled.routines.map((routine) => routine.name)).toEqual(['Bodyweight basics'])
    expect(compiled.days[0]?.routineName).toBe('Mi cuerpo completo')
    expect(compiled.days[1]?.routineName).toBe('Mi cuerpo completo')
  })
})

describe('compilePlanSource', () => {
  it('compiles sets, circuit and interval blocks into routines', () => {
    const compiled = compile(validSource)

    expect(compiled.routines).toHaveLength(2)
    const upper = at(compiled.routines, 0)
    expect(upper.name).toBe('Upper A')
    expect(upper.blocks.map((block) => block.format.kind)).toEqual(['every', 'every', 'timed'])

    const sets = at(upper.blocks, 0)
    expect(sets.exercises.map((exercise) => exerciseCatalogId(exercise.ref))).toEqual([
      'bench-press',
    ])
    expect(at(sets.exercises, 0).targets).toEqual([
      { metric: 'reps', value: 8, weightKg: 60, rpe: null },
    ])

    const circuit = at(upper.blocks, 1)
    expect(circuit.exercises.map((exercise) => exerciseCatalogId(exercise.ref))).toEqual([
      'push-up',
      'pull-up',
    ])

    const interval = at(upper.blocks, 2)
    expect(interval.format).toMatchObject({ kind: 'timed', workSeconds: 30, restSeconds: 60 })
    expect(at(interval.exercises, 0).targets[0]).toMatchObject({ metric: 'time', value: null })
  })

  it('compiles timed sets, circuits and amrap blocks', () => {
    const compiled = compile({
      ...validSource,
      routines: [
        {
          name: 'Conditioning',
          blocks: [
            {
              kind: 'sets',
              exercise: 'plank',
              sets: 3,
              seconds: 30,
              setDurationSeconds: 45,
            },
            {
              kind: 'circuit',
              rounds: 3,
              roundDurationSeconds: 120,
              exercises: [{ exercise: 'push-up', reps: 10 }],
            },
            {
              kind: 'amrap',
              durationSeconds: 120,
              exercises: [
                { exercise: 'burpee', reps: 5 },
                { exercise: 'air-squat', reps: 10 },
              ],
            },
          ],
        },
      ],
      days: [{ weekday: 1, routine: 'Conditioning' }],
    })

    const blocks = at(compiled.routines, 0).blocks
    expect(blocks.map((block) => block.format.kind)).toEqual(['timed', 'every', 'amrap'])

    // A hold keeps its work, and the rest of its window is the rest after it.
    const sets = at(blocks, 0)
    expect(sets.format).toMatchObject({ workSeconds: 30, restSeconds: 105 })

    const circuit = at(blocks, 1)
    expect(circuit.format).toMatchObject({ seconds: 120, per: 'round' })

    const amrap = at(blocks, 2)
    expect(amrap.format).toEqual({ kind: 'amrap', seconds: 120 })
    expect(amrap.exercises.map((exercise) => exerciseCatalogId(exercise.ref))).toEqual([
      'burpee',
      'air-squat',
    ])
  })

  it('puts sets and circuits on the clock and respects explicit values', () => {
    const compiled = compile({
      ...validSource,
      routines: [
        {
          name: 'Clocked',
          blocks: [
            { kind: 'sets', exercise: 'bench-press', sets: 3, reps: 8, restSeconds: 90 },
            { kind: 'sets', exercise: 'bench-press', sets: 3, reps: 8, setDurationSeconds: 40 },
            {
              kind: 'circuit',
              rounds: 2,
              restBetweenExercisesSeconds: 0,
              exercises: [
                { exercise: 'push-up', reps: 10 },
                { exercise: 'plank', seconds: 30 },
              ],
            },
            {
              kind: 'circuit',
              rounds: 2,
              exercises: [
                { exercise: 'push-up', reps: 10 },
                { exercise: 'plank', seconds: 30 },
              ],
            },
          ],
        },
      ],
      days: [{ weekday: 1, routine: 'Clocked' }],
    })

    const [folded, explicit, noStation, station] = at(compiled.routines, 0).blocks
    if (folded?.format.kind !== 'every' || explicit?.format.kind !== 'every') {
      throw new Error('expected sets in windows')
    }
    expect(folded.format.seconds).toBeGreaterThan(0)
    expect(folded.format.restBetweenRounds).toBe(0)
    expect(explicit.format.seconds).toBe(40)
    expect(explicit.format.restBetweenRounds).toBe(90)

    expect(noStation?.format).toMatchObject({ kind: 'every', per: 'round' })
    expect(station?.format).toMatchObject({ kind: 'timed', restSeconds: 10 })
  })

  it('resizes the window when an exercise is swapped for a per-side one', () => {
    const windowOf = (exercise: string) => {
      const block = at(
        at(
          compile({
            ...validSource,
            routines: [{ name: 'Swap', blocks: [{ kind: 'sets', exercise, sets: 3, reps: 10 }] }],
            days: [{ weekday: 1, routine: 'Swap' }],
          }).routines,
          0,
        ).blocks,
        0,
      )
      if (block.format.kind !== 'every') throw new Error('expected a window')
      return block.format.seconds
    }

    expect(windowOf('bulgarian-split-squat')).toBeGreaterThan(windowOf('back-squat'))
  })

  it('rejects an amrap without a duration or exercises', () => {
    const source = {
      ...validSource,
      routines: [
        {
          name: 'Broken',
          blocks: [{ kind: 'amrap', exercises: [{ exercise: 'burpee', reps: 5 }] }],
        },
      ],
      days: [{ weekday: 1, routine: 'Broken' }],
    }

    const codes = errorCodes(source)
    expect(codes).toContain('invalidField')
    expect(
      errorCodes({
        ...source,
        routines: [{ name: 'Broken', blocks: [{ kind: 'amrap', durationSeconds: 120 }] }],
      }),
    ).toContain('missingField')
  })

  it.each([
    [{ kind: 'emom', rounds: 5, exercises: [{ exercise: 'push-up' }] }, 'everySeconds'],
    [{ kind: 'emom', everySeconds: 60, exercises: [{ exercise: 'push-up' }] }, 'rounds'],
    [{ kind: 'emom', rounds: 5, everySeconds: 60 }, 'exercises'],
    [{ kind: 'ladder', exercises: [{ exercise: 'push-up' }] }, 'scheme'],
    [{ kind: 'ladder', scheme: [], exercises: [{ exercise: 'push-up' }] }, 'scheme'],
    [{ kind: 'ladder', scheme: [10, 0], exercises: [{ exercise: 'push-up' }] }, 'scheme'],
    [{ kind: 'ladder', scheme: [10, 5], exercises: [] }, 'exercises'],
    [{ kind: 'forTime', exercises: [{ exercise: 'push-up' }] }, 'rounds'],
    [{ kind: 'forTime', rounds: 3, exercises: [{ reps: 5 }] }, 'exercises[0].exercise'],
    [{ kind: 'sets', exercise: 'deadlift', sets: 3, warmup: 5 }, 'warmup'],
    [{ kind: 'sets', exercise: 'deadlift', sets: 3, warmup: [{ weightKg: 20 }] }, 'warmup[0].reps'],
    [{ kind: 'interval', exercise: 5, rounds: 3, workSeconds: 30 }, 'exercise'],
  ])('refuses %o', (block, field) => {
    const result = parsePlanSource(
      JSON.stringify({ ...validSource, routines: [{ name: 'Upper A', blocks: [block] }] }),
      { existingRoutineNames: ['Lower A'] },
    )

    expect(result.ok ? [] : result.errors.map(({ path }) => path)).toEqual([
      `routines[0].blocks[0].${field}`,
    ])
  })

  it('compiles EMOM, ladder and for-time blocks, warm-ups and the exercise of an interval', () => {
    const { routines } = compilePlanSource(
      parsedSource({
        planSourceVersion: 1,
        name: 'Kinds',
        days: [{ weekday: 1, routine: 'All' }],
        routines: [
          {
            name: 'All',
            blocks: [
              {
                kind: 'sets',
                exercise: 'back-squat',
                sets: 3,
                reps: 5,
                warmup: [{ reps: 8 }, { reps: 5, weightKg: 40 }],
              },
              // Ignored: nothing to ramp up to.
              { kind: 'sets', exercise: 'plank', sets: 3, seconds: 30, warmup: [{ reps: 5 }] },
              { kind: 'emom', rounds: 10, everySeconds: 60, exercises: [{ exercise: 'burpee' }] },
              { kind: 'ladder', scheme: [21, 15, 9], exercises: [{ exercise: 'thruster' }] },
              { kind: 'forTime', rounds: 3, exercises: [{ exercise: 'push-up', reps: 20 }] },
              { kind: 'interval', name: 'Easy', exercise: 'rowing', rounds: 1, workSeconds: 300 },
              { kind: 'interval', name: 'Odd', exercise: 'no such', rounds: 1, workSeconds: 300 },
            ],
          },
        ],
      }),
      { catalog: exerciseCatalog, existingRoutines: [], today: '2026-01-05' },
    )
    const blocks = at(routines, 0).blocks

    expect(blocks.map((block) => block.format.kind)).toEqual([
      'every',
      'timed',
      'every',
      'forTime',
      'forTime',
      'timed',
      'timed',
    ])
    expect(at(at(blocks, 0).exercises, 0).warmup).toEqual([
      { value: 8, weightKg: null },
      { value: 5, weightKg: 40 },
    ])
    expect(at(at(blocks, 1).exercises, 0).warmup).toEqual([])
    expect(at(blocks, 2).format).toMatchObject({ rounds: 10, seconds: 60, per: 'round' })
    expect(at(blocks, 3).format).toMatchObject({ rounds: 3, capSeconds: null })
    expect(at(at(blocks, 3).exercises, 0).targets.map((target) => target.value)).toEqual([
      21, 15, 9,
    ])
    expect(at(blocks, 4).format).toMatchObject({ rounds: 3, capSeconds: null })
    // An interval names its exercise, and keeps a name the catalog does not know as free text.
    expect(at(at(blocks, 5).exercises, 0).ref).toEqual({
      source: 'catalog',
      catalogId: 'rowing',
      name: 'Easy',
    })
    expect(at(at(blocks, 6).exercises, 0).ref).toMatchObject({ source: 'custom', name: 'Odd' })
  })

  it('builds the plan metadata and day mapping', () => {
    const compiled = compile(validSource)

    expect(compiled.plan).toMatchObject({
      name: 'Upper / Lower',
      description: 'Two sessions a week.',
      startDate: '2026-01-05',
    })
    expect(compiled.days).toEqual([
      { weekday: 1, routineName: 'Upper A' },
      { weekday: 3, routineName: 'Lower A' },
    ])
  })

  it('reuses existing routines by name instead of duplicating them', () => {
    const compiled = compile(validSource, {
      existingRoutines: [{ id: 'existing-1', name: 'upper a' }],
    })

    expect(compiled.routines.map((routine) => routine.name)).toEqual(['Lower A'])
    expect(compiled.days[0]?.routineName).toBe('Upper A')
  })

  it('keeps a new routine that shares a name with an existing one', () => {
    const compiled = compile(
      {
        ...validSource,
        // Answers do not always repeat a name with the same capitals.
        days: [
          { weekday: 1, routine: 'upper a' },
          { weekday: 3, routine: 'Lower A' },
        ],
      },
      { existingRoutines: [{ id: 'existing-1', name: 'Upper A' }], reuseByName: false },
    )

    expect(compiled.routines.map((routine) => routine.name)).toEqual(['Upper A 2', 'Lower A'])
    expect(compiled.days[0]?.routineName).toBe('Upper A 2')
  })

  it('keeps a new routine that shares a name with a library routine of the plan', () => {
    const library = at(defaultRoutines, 0)
    const compiled = compile(
      {
        planSourceVersion: 1,
        name: 'Mixed',
        days: [
          { weekday: 1, routine: library.name.en },
          { weekday: 3, library: library.id },
        ],
        routines: [
          {
            name: library.name.en,
            blocks: [{ kind: 'sets', exercise: 'deadlift', sets: 5, reps: 5 }],
          },
        ],
      },
      { reuseByName: false },
    )

    expect(compiled.days.map((day) => day.routineName)).toEqual([
      `${library.name.en} 2`,
      library.name.en,
    ])
    expect(compiled.routines).toHaveLength(2)
  })

  it('warns about unknown exercises until they are mapped or kept as text', () => {
    const source = {
      ...validSource,
      routines: [
        {
          name: 'Upper A',
          blocks: [{ kind: 'sets', exercise: 'Mystery press', sets: 2 }],
        },
      ],
      days: [{ weekday: 1, routine: 'Upper A' }],
    }

    const unknown = compile(source)
    expect(unknown.warnings.map((warning) => warning.code)).toContain('unknownExercise')
    const unknownBlock = at(at(unknown.routines, 0).blocks, 0)
    expect(exerciseCatalogId(at(unknownBlock.exercises, 0).ref)).toBeNull()

    const mapped = compile(source, {
      exerciseOverrides: { 'Mystery press': 'bench-press' },
    })
    expect(mapped.warnings.map((warning) => warning.code)).not.toContain('unknownExercise')
    const mappedBlock = at(at(mapped.routines, 0).blocks, 0)
    expect(exerciseCatalogId(at(mappedBlock.exercises, 0).ref)).toBe('bench-press')

    const free = compile(source, {
      exerciseOverrides: { 'Mystery press': 'free' },
    })
    expect(free.warnings.map((warning) => warning.code)).not.toContain('unknownExercise')
  })

  it('warns about sessions over the target time and about plans without rest', () => {
    const long = compile(validSource, { targetMinutes: 1 })
    expect(long.warnings.map((warning) => warning.code)).toContain('longSession')

    const everyDay = compile({
      ...validSource,
      days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        weekday,
        routine: weekday % 2 === 0 ? 'Lower A' : 'Upper A',
      })),
    })
    expect(everyDay.warnings.map((warning) => warning.code)).toContain('noRestDay')
  })
})

describe('broken answers', () => {
  it.each([
    '{"planSourceVersion": 1, "name": "A", "routines": [{"name": "Pull", "blocks": [',
    '```json\n{"planSourceVersion": 1, "days": [{"weekday": 1, "routine": "Pull"}]\n```',
    '{"name": "Cut",',
  ])('reports %s as incomplete', (text) => {
    expect(parsePlanSource(text)).toEqual({ ok: false, errors: [{ code: 'incomplete', path: '' }] })
  })

  it('names the routine behind an error path', () => {
    const answer = '{"routines": [{"name": "Pull"}]}'

    expect(locatePlanError('routines[0].blocks[1].sets', answer)).toMatchObject({
      routine: 'Pull',
      block: 2,
      field: 'sets',
    })
    expect(locatePlanError('routines[0].blocks[1].warmup[2].reps', answer)).toMatchObject({
      block: 2,
      field: 'warmup',
    })
    expect(locatePlanError('routines[0].blocks[0].exercises[1].reps', answer)).toMatchObject({
      exercise: 2,
      field: 'reps',
    })
  })
})
