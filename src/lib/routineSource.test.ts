// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines, libraryRoutine } from '@/data/defaultRoutines'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Block } from './blockModel'
import { exerciseCatalogId } from './exerciseRef'
import { exportRoutine } from './planExport'
import { buildPlanBrief, PLAN_SOURCE_SCHEMA_EXAMPLE } from './planPrompt'
import { parsePlanSource, type PlanSourceRoutine } from './planSource'
import {
  buildRoutineChangePrompt,
  buildRoutineCreatePrompt,
  buildRoutineRepairPrompt,
  ROUTINE_SOURCE_EXAMPLE,
  type RoutinePromptOptions,
} from './routinePrompt'
import {
  checkRoutine,
  compileRoutineSource,
  parseRoutineSource,
  routineChanges,
} from './routineSource'
import { catalogExerciseRef, customExerciseRef, type RoutineInput } from './routines'

const options: RoutinePromptOptions = {
  sessionMinutes: 45,
  equipment: ['dumbbell'],
  experience: 'intermediate',
  easeOn: ['lower-back'],
  outputLanguage: 'eu',
}

const sets = (id: string, value = 8, weightKg: number | null = null): Block =>
  createBlock(
    { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
    {
      exercises: [
        createExercise({
          ref: catalogExerciseRef(id),
          targets: [createTarget({ value, weightKg })],
        }),
      ],
    },
  )

const ropePull = customExerciseRef('Rope pull', 'With the thick rope of the garage')
const mine: RoutineInput = {
  name: 'Mine',
  description: 'For Mondays',
  blocks: [
    sets('back-squat', 5, 80),
    sets('bench-press', 8, 60),
    createBlock(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
      { exercises: [createExercise({ ref: ropePull, targets: [createTarget({ value: 10 })] })] },
    ),
  ],
}

type Exported = PlanSourceRoutine & { routineSourceVersion?: number }
const exported = (routine: RoutineInput = mine): Exported => ({
  routineSourceVersion: 1,
  ...exportRoutine(routine),
})

function read(answer: unknown): PlanSourceRoutine {
  const result = parseRoutineSource(typeof answer === 'string' ? answer : JSON.stringify(answer))
  if (!result.ok) {
    throw new Error(JSON.stringify(result.errors))
  }
  return result.source
}

const codes = (text: string) => {
  const result = parseRoutineSource(text)
  return result.ok ? [] : result.errors.map(({ code, path }) => `${code}:${path}`)
}

describe('parseRoutineSource', () => {
  it('reads a routine out of an answer, the last one of a chat', () => {
    const first = JSON.stringify({ ...exported(), name: 'First' })
    const last = JSON.stringify({ ...exported(), name: 'Last' })
    expect(
      read(`Sure!\n\`\`\`json\n${first}\n\`\`\`\nAnd now:\n\`\`\`json\n${last}\n\`\`\``).name,
    ).toBe('Last')
  })

  it('takes an answer without its version', () => {
    expect(read(exportRoutine(mine)).name).toBe('Mine')
  })

  it('has an example that is valid, and never imports it nor the prompt', () => {
    expect(
      read(` ${ROUTINE_SOURCE_EXAMPLE.replace('Strength and engine', 'Mine')}`).blocks,
    ).toHaveLength(5)
    expect(codes(ROUTINE_SOURCE_EXAMPLE)).toEqual(['invalidJson:$'])

    const prompt = buildRoutineChangePrompt(options, { request: 'x', routine: mine, minutes: 45 })
    expect(codes(prompt)).toEqual(['promptPasted:'])
    expect(codes(buildRoutineRepairPrompt([], JSON.stringify(exported())))).toEqual([
      'promptPasted:',
    ])
  })

  it('tells a plan and a routine apart, both ways', () => {
    const plan = PLAN_SOURCE_SCHEMA_EXAMPLE.replace('"Full body"', '"Mine"')
    expect(codes(plan)).toEqual(['isPlan:'])

    const result = parsePlanSource(JSON.stringify(exported()))
    expect(result.ok ? null : result.errors[0]?.code).toBe('isRoutine')
  })

  it('says where an error is, from the routine', () => {
    const answer = {
      ...exported(),
      blocks: [{ format: 'every', rounds: 3, restSeconds: 60, exercises: [{ reps: 5 }] }],
    }
    expect(codes(JSON.stringify(answer))).toEqual(['missingField:blocks[0].exercises[0].exercise'])
    expect(codes(JSON.stringify({ ...exported(), routineSourceVersion: 7 }))).toEqual([
      'invalidVersion:routineSourceVersion',
    ])
    expect(codes(JSON.stringify(exported()).slice(0, 90))).toEqual(['incomplete:'])
    expect(codes('I cannot do that')).toEqual(['invalidJson:$'])
  })
})

describe('compileRoutineSource', () => {
  it.each(defaultRoutines.map((library) => [library.id, library] as const))(
    'gives back the same blocks when nothing changes: %s',
    (_, library) => {
      const original = createRoutineFromDefault(library, 'es')
      const { routine, choices } = compileRoutineSource(read(exported(original)), original)

      expect(routine.blocks).toEqual(original.blocks)
      expect(choices).toEqual({})
      expect(routineChanges(original.blocks, routine.blocks)).toEqual({
        added: [],
        removed: [],
        changed: [],
        onlyBlocks: false,
      })
    },
  )

  it('keeps the blocks that did not change, even with their fields in another way', () => {
    const answer = exported()
    const [squat, bench, rope] = answer.blocks
    const { routine } = compileRoutineSource(
      read({
        ...answer,
        blocks: [
          { ...squat, exercises: [{ exercise: 'goblet-squat', reps: 10 }] },
          { restBetweenExercisesSeconds: 0, ...bench },
          rope,
        ],
      }),
      mine,
    )

    expect(routine.blocks[0]).not.toBe(mine.blocks[0])
    expect(routine.blocks[1]).toBe(mine.blocks[1])
    // With its description, which the prompt does not carry.
    expect(routine.blocks[2]).toBe(mine.blocks[2])
  })

  it("keeps the user's own exercises in a block that changes, and never asks about them", () => {
    const answer = exported()
    const last = answer.blocks[2]
    const { routine, choices } = compileRoutineSource(
      read({ ...answer, blocks: [{ ...last, rounds: 4 }] }),
      mine,
    )

    expect(routine.blocks[0]?.exercises[0]?.ref).toEqual(ropePull)
    expect(choices).toEqual({})
  })

  it('asks about the names that are new and not in the catalog', () => {
    const answer = read({
      ...exported(),
      blocks: [{ format: 'untilDone', rounds: 3, exercises: [{ exercise: 'Mystery press' }] }],
    })
    expect(compileRoutineSource(answer, mine).choices).toEqual({ 'Mystery press': 'free' })

    const chosen = compileRoutineSource(answer, mine, { 'Mystery press': 'bench-press' })
    expect(chosen.choices).toEqual({ 'Mystery press': 'bench-press' })
    const ref = chosen.routine.blocks[0]?.exercises[0]?.ref
    expect(ref && exerciseCatalogId(ref)).toBe('bench-press')
  })
})

describe('routineChanges', () => {
  it('names what was added, removed and changed', () => {
    const [squat, bench] = mine.blocks
    if (!squat || !bench) throw new Error('two blocks')
    const changes = routineChanges(
      [squat, bench],
      [sets('goblet-squat', 10), sets('bench-press', 6, 60)],
    )
    expect(changes).toEqual({
      added: [catalogExerciseRef('goblet-squat')],
      removed: [catalogExerciseRef('back-squat')],
      changed: [catalogExerciseRef('bench-press')],
      onlyBlocks: false,
    })
  })

  it('pairs the equal ones first when an exercise comes twice', () => {
    const changes = routineChanges(
      [sets('push-up', 10), sets('push-up', 20)],
      [sets('push-up', 20)],
    )
    expect(changes).toMatchObject({ added: [], changed: [] })
    expect(changes.removed).toHaveLength(1)
  })

  it('notices another order', () => {
    const [squat, bench] = mine.blocks
    if (!squat || !bench) throw new Error('two blocks')
    expect(routineChanges([squat, bench], [bench, squat])).toEqual({
      added: [],
      removed: [],
      changed: [],
      onlyBlocks: true,
    })
  })
})

describe('checkRoutine', () => {
  const answers = {
    sessionMinutes: 60,
    equipment: ['barbell' as const, 'bench' as const],
    easeOn: [],
  }

  it('has nothing to say about the routine as it was', () => {
    expect(checkRoutine(mine.blocks, mine.blocks, answers)).toEqual({
      tooLong: null,
      equipment: [],
      sore: [],
      newWeights: [],
    })
  })

  it('says when it is over the time by more than a fifth', () => {
    expect(
      checkRoutine(mine.blocks, mine.blocks, { ...answers, sessionMinutes: 5 }).tooLong,
    ).toBeGreaterThan(360)
  })

  it('says what equipment is missing, what loads a sore area and which weights are new', () => {
    const jump = catalogExerciseRef('box-jump')
    const checks = checkRoutine(
      [sets('box-jump', 3), sets('back-squat', 5, 90), sets('bench-press', 8, 60)],
      mine.blocks,
      { ...answers, easeOn: ['jumping'] },
    )
    expect(checks.equipment).toEqual(['box'])
    expect(checks.sore).toEqual([jump])
    expect(checks.newWeights).toEqual([catalogExerciseRef('back-squat')])
  })
})

describe('a routine with no original', () => {
  it('compiles whole, and asks about the names out of the catalog', () => {
    const { routine, choices } = compileRoutineSource(
      read({
        routineSourceVersion: 1,
        name: 'New',
        blocks: [
          { format: 'every', rounds: 5, everySeconds: 60, exercises: [{ exercise: 'push-up' }] },
          { format: 'amrap', durationSeconds: 300, exercises: [{ exercise: 'Rope pull' }] },
        ],
      }),
      { name: '', description: '', blocks: [] },
    )
    expect(routine).toMatchObject({ name: 'New', description: '' })
    expect(routine.blocks.map(({ format }) => format.kind)).toEqual(['every', 'amrap'])
    expect(Object.keys(choices)).toEqual(['Rope pull'])
  })

  it('has every weight as a new one', () => {
    const answers = { sessionMinutes: 60, equipment: ['barbell' as const], easeOn: [] }
    expect(checkRoutine([sets('back-squat', 5, 80)], [], answers).newWeights).toEqual([
      catalogExerciseRef('back-squat'),
    ])
  })
})

describe('buildRoutineCreatePrompt', () => {
  const prompt = buildRoutineCreatePrompt(options, '  EMOMs only ')

  it('carries the request, the limits and the language, and no routine', () => {
    expect(prompt).toContain('What the athlete asks for\nEMOMs only\n')
    expect(prompt).toContain('Session length: 45 minutes')
    expect(prompt).toContain('Available equipment: dumbbell')
    expect(prompt).toContain('Go easy on: lower back')
    expect(prompt).toContain('in Basque')
    expect(prompt).not.toMatch(/current routine|parts you change|already has\./i)
    expect(prompt).not.toContain('\nback-squat | ')
  })

  it('shares the format and the coaching rules with the change prompt', () => {
    const change = buildRoutineChangePrompt(options, { request: 'x', routine: mine, minutes: 40 })
    const shared = (text: string) => [
      /- Order: warmup[^]*?\n\n/.exec(text)?.[0],
      /\nBlocks\n[^]*?\n\nHands-free/.exec(text)?.[0],
    ]
    expect(shared(prompt)).not.toContain(undefined)
    expect(shared(prompt)).toEqual(shared(change))
  })

  it('is never read as an answer', () => {
    expect(codes(prompt)).toEqual(['promptPasted:'])
  })
})

describe('buildRoutineChangePrompt', () => {
  const prompt = buildRoutineChangePrompt(options, {
    request: '  Quiet, please ',
    routine: mine,
    minutes: 40,
  })

  it('carries the request, the routine, the limits and the language', () => {
    expect(prompt).toContain('What the athlete asks for\nQuiet, please\n')
    expect(prompt).toContain('about 40 minutes')
    expect(prompt).toContain('Session length: 45 minutes')
    expect(prompt).toContain('Go easy on: lower back')
    expect(prompt).toContain('in Basque')
    expect(prompt).toContain('"weightKg": 80')
    expect(prompt).not.toContain('planSourceVersion')
  })

  it("lists the routine's exercises even without their equipment, and nothing else that needs it", () => {
    expect(prompt).toContain('\nback-squat | ')
    expect(prompt).not.toContain('\nfront-squat | ')
  })

  it('shares its rules with the plan prompt', () => {
    const brief = buildPlanBrief({
      goal: '',
      timesPerWeek: 1,
      sessionMinutes: 45,
      equipment: [],
      experience: 'beginner',
      easeOn: [],
      notes: '',
      outputLanguage: 'en',
    })
    const blocks = (text: string) => /- "every": .*/.exec(text)?.[0]
    expect(blocks(prompt)).toBeDefined()
    expect(blocks(prompt)).toBe(blocks(brief))
  })

  it('works for a library routine', () => {
    const library = libraryRoutine('push-day')
    if (!library) throw new Error('push-day is in the library')
    const routine = createRoutineFromDefault(library, 'en')
    expect(buildRoutineChangePrompt(options, { request: 'x', routine, minutes: 45 })).toContain(
      routine.name,
    )
  })
})
