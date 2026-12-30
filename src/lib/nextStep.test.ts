import { describe, expect, it } from 'vitest'
import type { Amount, Block, Format, Target } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { acceptStep, declineStep, followsStep, nextSteps } from './nextStep'
import {
  catalogExerciseRef,
  type PerformedItem,
  type Routine,
  type WorkoutSession,
} from './routines'
import type { PerformanceSource } from './history'
import { createRun } from './runClock'
import { sessionBlocks } from './runTimeline'
import { toDisplayWeight, type WeightUnit } from './units'

const CREATED = '2026-01-01T10:00:00.000Z'
const NOW = new Date('2026-01-20T10:00:00.000Z')
const day = (date: number) => `2026-01-${String(date).padStart(2, '0')}T10:00:00.000Z`

const setsOf3: Format = {
  kind: 'untilDone',
  rounds: 3,
  restBetweenExercises: 0,
  restBetweenRounds: 90,
}

type Setup = {
  id?: string
  value?: Amount
  weightKg?: number | null
  targets?: Target[]
  sides?: 'together' | 'inTurn'
  format?: Format
}

function routineOf({
  id = 'back-squat',
  value = 10,
  weightKg = null,
  targets = [createTarget({ value, weightKg })],
  sides = 'together',
  format = setsOf3,
}: Setup = {}): Routine {
  const exercise = createExercise({ id: 'x', ref: catalogExerciseRef(id), targets, sides })
  return {
    id: 'r',
    name: 'R',
    description: '',
    blocks: [createBlock(format, { id: 'block', exercises: [exercise] })],
    libraryRoutineId: null,
    createdAt: CREATED,
    updatedAt: CREATED,
  }
}

type Done = { weights: number | null | (number | null)[]; rpe?: number; confirmed?: boolean | null }

/** A session of the routine with these reps per entry. */
function session(
  routine: Routine,
  finishedAt: string,
  reps: number[],
  { weights, rpe, confirmed = true }: Done,
): WorkoutSession {
  const block = routine.blocks[0] as Block
  const exercise = block.exercises[0] as Block['exercises'][number]
  const perSide = exercise.sides === 'inTurn'
  const items = reps.map((value, setIndex): PerformedItem => {
    const round = perSide ? Math.floor(setIndex / 2) : setIndex
    return {
      blockId: block.id,
      exerciseName: 'X',
      catalogId: exercise.ref.source === 'catalog' ? exercise.ref.catalogId : null,
      roundIndex: round,
      setIndex,
      side: perSide ? (setIndex % 2 ? 'right' : 'left') : null,
      target: exercise.targets[round] ?? (exercise.targets[0] as Target),
      actual: {
        value,
        weightKg: Array.isArray(weights) ? (weights[setIndex] ?? null) : weights,
        rpe: rpe ?? null,
        durationSeconds: null,
      },
      completedAt: finishedAt,
      ...(confirmed === null ? {} : { confirmed }),
    }
  })
  return {
    id: finishedAt,
    routineId: routine.id,
    routineName: 'R',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 60,
    prescription: routine.blocks,
    items,
    plan: null,
    notes: '',
  }
}

const suggest = (
  routine: Routine,
  sessions: WorkoutSession[],
  { unit = 'kg' as WeightUnit, now = NOW, logged = [] as PerformanceSource[] } = {},
) => nextSteps(routine, sessions, { logged, language: 'en', unit, now }).x

/** The suggestion after one session. */
const after = (setup: Setup, reps: number[], done: Done, options?: { unit?: WeightUnit }) => {
  const routine = routineOf(setup)
  return suggest(routine, [session(routine, day(18), reps, done)], options)
}

describe('nextSteps: fixed reps', () => {
  it('suggests a small step when every set got there', () => {
    expect(after({}, [10, 11, 10], { weights: 40, rpe: 8 })).toMatchObject({
      kind: 'load',
      reason: 'complete',
      from: [40, 40, 40],
      weights: [42.5, 42.5, 42.5],
      reps: null,
      last: { sets: 3, reps: null },
    })
  })

  it('reads the sets that were asked for, and not one added during the workout', () => {
    const routine = routineOf({ weightKg: 60 })
    const steps = (reps: number[]) =>
      nextSteps(routine, [session(routine, day(10), reps, { weights: 60 })], {
        logged: [],
        language: 'en',
        unit: 'kg',
        now: NOW,
      })
    expect(steps([10, 10, 10, 6]).x).toMatchObject({ kind: 'load' })
    expect(steps([10, 10])).toEqual({})
  })

  it('stays when reps were missed or a set was rated max', () => {
    expect(after({}, [10, 10, 9], { weights: 40 })).toMatchObject({
      kind: 'same',
      reason: 'missed',
      weights: [40, 40, 40],
    })
    expect(after({}, [10, 10, 10], { weights: 40, rpe: 10 })).toMatchObject({
      kind: 'same',
      reason: 'max',
    })
  })

  it('goes about 10% lighter after three misses in a row at the same weight', () => {
    const routine = routineOf()
    const miss = (date: number, weights = 60) =>
      session(routine, day(date), [10, 9, 8], { weights })
    expect(suggest(routine, [miss(14), miss(16)])).toMatchObject({ kind: 'same' })
    expect(suggest(routine, [miss(14, 57.5), miss(16), miss(18)])).toMatchObject({ kind: 'same' })
    expect(suggest(routine, [miss(14), miss(16), miss(18)])).toMatchObject({
      kind: 'lighter',
      reason: 'missedAgain',
      weights: [55, 55, 55],
    })
    const good = session(routine, day(16), [10, 10, 10], { weights: 60 })
    expect(suggest(routine, [miss(14), good, miss(18), miss(12)])).toMatchObject({ kind: 'same' })
  })

  it('says nothing unless every set was logged and confirmed', () => {
    expect(after({}, [10, 10, 10], { weights: 40, confirmed: false })).toBeUndefined()
    expect(after({}, [10, 10, 10], { weights: 40, confirmed: null })).toBeUndefined()
    expect(after({}, [10, 10], { weights: 40 })).toBeUndefined()
    expect(suggest(routineOf(), [])).toBeUndefined()
  })

  it('does not look past the last time for a confirmed one', () => {
    const routine = routineOf()
    const good = session(routine, day(15), [10, 10, 10], { weights: 40 })
    const unsure = session(routine, day(18), [10, 10, 10], { weights: 40, confirmed: false })
    expect(suggest(routine, [good, unsure])).toBeUndefined()
  })

  it('says nothing when the sets had several weights or the target changed since', () => {
    expect(after({}, [10, 10, 10], { weights: [40, 42.5, 45] })).toBeUndefined()
    const done = session(routineOf(), day(18), [10, 10, 10], { weights: 40 })
    expect(suggest(routineOf({ value: 8 }), [done])).toBeUndefined()
  })

  it('leaves a weight the user wrote in the routine since', () => {
    const edited = (weightKg: number) => ({ ...routineOf({ weightKg }), updatedAt: day(19) })
    const done = session(routineOf(), day(18), [10, 10, 10], { weights: 40 })
    expect(suggest(edited(50), [done])).toBeUndefined()
    // Saving the loads after finishing is an edit too.
    expect(suggest(edited(40), [done])).toMatchObject({ kind: 'load' })
  })
})

describe('nextSteps: ranges', () => {
  const range = { value: { min: 8, max: 12 } }

  it('goes up from the top, back to the bottom', () => {
    expect(after(range, [12, 12, 12], { weights: 40 })).toMatchObject({
      kind: 'load',
      weights: [42.5, 42.5, 42.5],
      reps: null,
    })
  })

  it('asks for one more rep inside it, never over the top', () => {
    expect(after(range, [12, 10, 9], { weights: 40 })).toMatchObject({
      kind: 'reps',
      reason: 'inRange',
      weights: [40, 40, 40],
      reps: [12, 11, 10],
    })
  })

  it('counts under the bottom as missed', () => {
    expect(after(range, [12, 10, 7], { weights: 40 })).toMatchObject({ reason: 'missed' })
  })

  it('goes up from "5 or more"', () => {
    expect(after({ value: { min: 5, max: null } }, [5, 6, 8], { weights: 60 })).toMatchObject({
      kind: 'load',
    })
  })
})

describe('nextSteps: equipment', () => {
  const raise = { id: 'lateral-raise' }

  it('asks for reps first when the step is a large share of the weight', () => {
    expect(after(raise, [10, 10, 10], { weights: 6 })).toMatchObject({
      kind: 'reps',
      reason: 'complete',
      reps: [11, 11, 11],
    })
    expect(after(raise, [15, 15, 15], { weights: 6 })).toMatchObject({
      kind: 'load',
      weights: [8, 8, 8],
    })
    // A range asked for the reps already.
    expect(
      after({ ...raise, value: { min: 8, max: 12 } }, [12, 12, 12], { weights: 6 }),
    ).toMatchObject({ kind: 'load', weights: [8, 8, 8] })
  })

  it('takes help away on assisted exercises, and gives more after three misses', () => {
    const assisted = { id: 'assisted-pull-up-machine' }
    expect(after(assisted, [10, 10, 10], { weights: 20 })).toMatchObject({
      kind: 'load',
      weights: [17.5, 17.5, 17.5],
    })
    // Not down to nothing: that is another exercise.
    expect(after(assisted, [10, 10, 10], { weights: 2.5 })).toMatchObject({ kind: 'reps' })
    const routine = routineOf(assisted)
    const misses = [14, 16, 18].map((date) =>
      session(routine, day(date), [10, 8, 7], { weights: 20 }),
    )
    expect(suggest(routine, misses)).toMatchObject({ kind: 'lighter', weights: [22.5, 22.5, 22.5] })
  })

  it('asks for reps without a weight, up to 15', () => {
    const pushUp = { id: 'push-up' }
    expect(after(pushUp, [10, 10, 10], { weights: null })).toMatchObject({
      kind: 'reps',
      weights: [null, null, null],
      reps: [11, 11, 11],
    })
    expect(after(pushUp, [15, 15, 15], { weights: null })).toBeUndefined()
    expect(after(pushUp, [10, 9, 8], { weights: null })).toBeUndefined()
  })

  it('takes whole steps in pounds', () => {
    const step = after({}, [10, 10, 10], { weights: 45.36 }, { unit: 'lb' })
    expect(step?.kind).toBe('load')
    expect(toDisplayWeight(step?.weights[0] ?? null, 'lb')).toBe(105)
  })
})

describe('nextSteps: shape of the block', () => {
  it('keeps a weight for each set', () => {
    const targets = [60, 70, 80].map((weightKg) => createTarget({ value: 5, weightKg }))
    expect(after({ targets }, [5, 5, 5], { weights: [60, 70, 80] })).toMatchObject({
      kind: 'load',
      weights: [62.5, 72.5, 82.5],
    })
  })

  it('needs both sides, and counts them as one set', () => {
    const sides = { id: 'bulgarian-split-squat', sides: 'inTurn' } as const
    expect(after(sides, [10, 10, 10, 10, 10, 10], { weights: 20 })).toMatchObject({
      kind: 'load',
      last: { sets: 3, reps: 10 },
    })
    expect(after(sides, [10, 10, 10, 9, 10, 10], { weights: 20 })).toMatchObject({
      reason: 'missed',
    })
  })

  it('leaves out work the clock limits, fast reps and stretches', () => {
    const every = (seconds: number): Format => ({
      kind: 'every',
      rounds: 3,
      seconds,
      per: 'round',
      restBetweenRounds: 0,
    })
    const done = { weights: 40 }
    expect(after({ format: every(150) }, [10, 10, 10], done)).toMatchObject({ kind: 'load' })
    expect(after({ format: every(60) }, [10, 10, 10], done)).toBeUndefined()
    expect(after({ id: 'squat-jump' }, [10, 10, 10], { weights: null })).toBeUndefined()
    expect(after({ id: 'kettlebell-swing' }, [10, 10, 10], { weights: 16 })).toBeUndefined()
  })
})

describe('nextSteps: after a break', () => {
  const routine = routineOf()
  const good = (date: string) => session(routine, date, [10, 10, 10], { weights: 40 })

  it('never suggests more after four weeks, nor in the first two back', () => {
    const now = new Date('2026-02-16T10:00:00.000Z')
    expect(suggest(routine, [good(day(18))], { now })).toMatchObject({
      kind: 'same',
      reason: 'break',
    })
    const back = good('2026-02-15T10:00:00.000Z')
    expect(suggest(routine, [good(day(10)), back], { now })).toMatchObject({ reason: 'break' })
  })

  it('counts a break from this exercise alone', () => {
    const now = new Date('2026-02-20T10:00:00.000Z')
    const others = ['2026-01-28', '2026-02-08', '2026-02-18'].map((date) => ({
      ...good(`${date}T10:00:00.000Z`),
      items: [],
    }))
    expect(suggest(routine, [good(day(18)), ...others], { now })).toMatchObject({ reason: 'break' })
  })
})

describe('nextSteps: the same exercise in another routine', () => {
  /** The same exercise in a routine of its own, with other ids. */
  const elsewhere = (setup?: Setup): Routine => {
    const routine = routineOf(setup)
    const blocks = routine.blocks.map((block) => ({ ...block, id: 'other-block' }))
    return { ...routine, id: 'other', blocks }
  }
  const done = (date: number, reps = [10, 10, 10], setup?: Setup, weights: number | null = 40) =>
    session(elsewhere(setup), day(date), reps, { weights })

  it('suggests from the same sets and reps, and says where from', () => {
    expect(suggest(routineOf(), [done(18)])).toMatchObject({
      kind: 'load',
      weights: [42.5, 42.5, 42.5],
      elsewhere: true,
    })
    const own = session(routineOf(), day(18), [10, 10, 10], { weights: 40 })
    expect(suggest(routineOf(), [own])).toMatchObject({ elsewhere: false })
    // Another block of this same routine.
    expect(suggest(routineOf(), [{ ...done(18), routineId: 'r' }])).toMatchObject({
      kind: 'load',
      elsewhere: false,
    })
  })

  it('says nothing from other reps, other sets or a set added', () => {
    expect(suggest(routineOf({ value: 5 }), [done(18)])).toBeUndefined()
    expect(suggest(routineOf({ value: { min: 8, max: 12 } }), [done(18)])).toBeUndefined()
    const four = { format: { ...setsOf3, rounds: 4 } as Format }
    expect(suggest(routineOf(four), [done(18)])).toBeUndefined()
    expect(suggest(routineOf(), [done(18, [10, 10, 10, 10], four)])).toBeUndefined()
    expect(suggest(routineOf(), [done(18, [10, 10, 10, 10])])).toBeUndefined()
  })

  it('says nothing from a circuit, or from one side at a time against both', () => {
    const circuit = done(18)
    const prescription = circuit.prescription.map((block) => ({
      ...block,
      exercises: [...block.exercises, createExercise({ id: 'y' })],
    }))
    expect(suggest(routineOf(), [{ ...circuit, prescription }])).toBeUndefined()
    const id = 'bulgarian-split-squat'
    const six = { id, format: { ...setsOf3, rounds: 6 } as Format }
    const sides = [done(18, [10, 10, 10, 10, 10, 10], { id, sides: 'inTurn' })]
    expect(suggest(routineOf(six), sides)).toBeUndefined()
    expect(suggest(routineOf({ id, sides: 'inTurn' }), sides)).toMatchObject({ kind: 'load' })
  })

  it('stays after a missed set, and goes lighter after three in that block', () => {
    const miss = (date: number) => done(date, [10, 9, 8], undefined, 60)
    expect(suggest(routineOf(), [miss(18)])).toMatchObject({ kind: 'same', reason: 'missed' })
    expect(suggest(routineOf(), [miss(14), miss(16), miss(18)])).toMatchObject({
      kind: 'lighter',
      weights: [55, 55, 55],
    })
  })

  it('never suggests more after a break', () => {
    const now = new Date('2026-02-20T10:00:00.000Z')
    expect(suggest(routineOf(), [done(18)], { now })).toMatchObject({
      kind: 'same',
      reason: 'break',
    })
  })

  it('takes help away on assisted exercises', () => {
    const assisted = { id: 'assisted-pull-up-machine' }
    expect(suggest(routineOf(assisted), [done(18, [10, 10, 10], assisted, 20)])).toMatchObject({
      kind: 'load',
      weights: [17.5, 17.5, 17.5],
      elsewhere: true,
    })
  })

  it('goes by what this block did, even when the other is newer', () => {
    const own = session(routineOf(), day(12), [10, 10, 10], { weights: 30 })
    expect(suggest(routineOf(), [own, done(18)])).toMatchObject({ weights: [32.5, 32.5, 32.5] })
    const unsure = session(routineOf(), day(12), [10, 10, 10], { weights: 30, confirmed: false })
    expect(suggest(routineOf(), [unsure, done(18)])).toBeUndefined()
  })

  it('leaves a weight the user wrote, whenever that was', () => {
    expect(suggest(routineOf({ weightKg: 50 }), [done(18)])).toBeUndefined()
    expect(suggest(routineOf({ weightKg: 40 }), [done(18)])).toMatchObject({ kind: 'load' })
  })

  it('does not look past the last time, logged by hand or not', () => {
    const heavier = done(19, [5, 5, 5], { value: 5 }, 60)
    expect(suggest(routineOf(), [done(18), heavier])).toBeUndefined()
    const logged = (date: number) => [{ finishedAt: day(date), items: heavier.items }]
    expect(suggest(routineOf(), [done(18)], { logged: logged(19) })).toBeUndefined()
    expect(suggest(routineOf(), [done(18)], { logged: logged(17) })).toMatchObject({ kind: 'load' })
  })
})

describe('taking a suggestion', () => {
  const start = (routine: Routine, weightKg: number | null) =>
    createRun(
      { ...routine, libraryRoutineId: null },
      { readySeconds: 0, plan: null, loads: weightKg === null ? {} : { x: [weightKg] } },
    )

  it('changes the load of every set, and back', () => {
    const routine = routineOf()
    const step = suggest(routine, [session(routine, day(18), [10, 10, 10], { weights: 40 })])
    if (!step) throw new Error('no suggestion')

    const run = start(routine, 40)
    expect(followsStep(run, 'x', step)).toBe(false)
    const taken = acceptStep(run, 'x', step)
    expect(followsStep(taken, 'x', step)).toBe(true)
    expect(taken.entries.x?.map(({ weightKg }) => weightKg)).toEqual([42.5, 42.5, 42.5])
    expect(sessionBlocks(taken)[0]?.exercises[0]?.targets[0]?.weightKg).toBe(42.5)
    const left = declineStep(taken, 'x', step, [40])
    expect(left.entries).toEqual(run.entries)
  })

  it('goes back to a workout that opened with no weight', () => {
    const routine = routineOf()
    const step = suggest(routine, [session(routine, day(18), [10, 10, 10], { weights: 40 })])
    if (!step) throw new Error('no suggestion')

    const run = start(routine, null)
    const left = declineStep(acceptStep(run, 'x', step), 'x', step, [null])
    expect(left.entries).toEqual(run.entries)
  })

  it('changes the reps to do, and leaves the target and the confirmation alone', () => {
    const routine = routineOf({ value: { min: 8, max: 12 } })
    const step = suggest(routine, [session(routine, day(18), [12, 10, 9], { weights: 40 })])
    if (!step) throw new Error('no suggestion')

    const run = start(routine, 40)
    const taken = acceptStep(run, 'x', step)
    expect(taken.entries.x?.map(({ value }) => value)).toEqual([12, 11, 10])
    expect(taken.entries.x?.every(({ confirmed }) => !confirmed)).toBe(true)
    expect(sessionBlocks(taken)[0]?.exercises[0]?.targets[0]?.value).toEqual({ min: 8, max: 12 })
    expect(declineStep(taken, 'x', step, [40]).entries).toEqual(run.entries)
  })
})
