// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { createBlock, createExercise, createTarget, totalEntries } from './blockHelpers'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { summarizeSessions } from './history'
import { customExerciseRef, type Routine } from './routines'
import {
  addRound,
  advance,
  createRun,
  editEntry,
  finishWork,
  rateEntry,
  setLoad,
  start,
  toggleEntry,
} from './runClock'
import type { Run } from './runState'
import { currentSegment, leadRemaining, remainingSeconds, runPhase } from './runTimeline'
import { isWorkoutSession } from './validators'
import {
  applySessionLoads,
  buildSession,
  changedLoads,
  countDoneSets,
  isStepDone,
  totalSets,
  unrunAmraps,
  workoutProgress,
  workoutSteps,
} from './workout'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000
const t = (key: string) => key

const ex = (
  id: string,
  options: {
    sides?: Sides
    metric?: Target['metric']
    value?: Target['value']
    targets?: Target[]
    weightKg?: number | null
    name?: string
  } = {},
): Exercise =>
  createExercise({
    id,
    ref: customExerciseRef(options.name ?? id),
    sides: options.sides ?? 'together',
    targets: options.targets ?? [
      createTarget({
        metric: options.metric ?? 'reps',
        value: options.value === undefined ? 10 : options.value,
        weightKg: options.weightKg ?? null,
      }),
    ],
  })

const blk = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })

const sets = (rounds: number, restBetweenRounds = 60): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds,
})
const every = (rounds: number, seconds = 60): Format => ({
  kind: 'every',
  rounds,
  seconds,
  per: 'round',
  restBetweenRounds: 0,
})
const amrap = (seconds: number): Format => ({ kind: 'amrap', seconds })
const forTime = (rounds = 1): Format => ({ kind: 'forTime', rounds, capSeconds: null })

function make(blocks: Block[], ready = 0): Run {
  return createRun(
    { id: 'r', name: 'Routine', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: ready },
  )
}

describe('workoutSteps', () => {
  it('lists one step per entry, in the order of the timeline, with its place', () => {
    const run = make([
      blk('a', sets(2), [ex('squat', { name: 'Squat' })]),
      blk('b', { ...sets(2) }, [
        ex('row', { sides: 'inTurn', name: 'Row' }),
        ex('curl', { name: 'Curl' }),
      ]),
    ])
    const steps = workoutSteps(run, 'en', t)

    expect(steps.map((step) => `${step.key}:${step.index}`)).toEqual([
      'squat:0',
      'squat:1',
      'row:0',
      'row:1',
      'curl:0',
      'row:2',
      'row:3',
      'curl:1',
    ])
    expect(steps[0]).toMatchObject({
      blockId: 'a',
      repeat: 0,
      round: 0,
      side: null,
      metric: 'reps',
      targetValue: 10,
      label: 'Squat · workout.set 1',
    })
    expect(steps[2]).toMatchObject({
      side: 'left',
      round: 0,
      label: 'Row · workout.sides.left · workout.round 1',
    })
    expect(steps[5]).toMatchObject({ side: 'left', round: 1 })
  })

  it('says which repeat when a block repeats, and numbers the round within it', () => {
    const run = make([
      blk('a', sets(2), [ex('squat', { name: 'Squat' })], {
        repeat: { times: 2, restSeconds: 30 },
      }),
    ])
    const steps = workoutSteps(run, 'en', t)
    expect(steps).toHaveLength(4)
    expect(steps[2]).toMatchObject({ repeat: 1, round: 0, index: 2 })
    expect(steps[2]?.label).toBe('Squat · workout.set 1 · workout.repeat 2')
    expect(steps[0]?.label).toBe('Squat · workout.set 1 · workout.repeat 1')
  })

  it('has no step for an AMRAP, which logs rounds, and keeps ranges as the top number', () => {
    const run = make([
      blk('m', amrap(60), [ex('a')]),
      blk('s', sets(1), [ex('b', { value: { min: 8, max: 12 } })]),
    ])
    const steps = workoutSteps(run, 'en', t)
    expect(steps.map((step) => step.key)).toEqual(['b'])
    expect(steps[0]).toMatchObject({ targetValue: 12, target: { value: { min: 8, max: 12 } } })
  })

  it('follows the order of the session, not of the routine', () => {
    const run = { ...make([blk('a', sets(1), [ex('x')]), blk('b', sets(1), [ex('y')])]) }
    expect(
      workoutSteps({ ...run, blockOrder: ['b', 'a'] }, 'en', t).map((step) => step.key),
    ).toEqual(['y', 'x'])
  })
})

describe('counting', () => {
  const run = () =>
    make([
      blk('a', sets(2), [ex('x')]),
      blk('m', amrap(60), [ex('y')]),
      blk('e', every(2), [ex('p'), ex('q')]),
    ])

  it('counts every entry as a set and the done ones', () => {
    let state = run()
    expect(totalSets(state)).toBe(6)
    expect(countDoneSets(state)).toBe(0)
    state = toggleEntry(state, at(1), 'x', 0)
    state = toggleEntry(state, at(2), 'p', 1)
    expect(countDoneSets(state)).toBe(2)
    const [first] = workoutSteps(state, 'en', t)
    expect(first && isStepDone(first, state)).toBe(true)
  })

  it('knows the AMRAPs nobody ran, and counts each as a unit of progress', () => {
    let state = run()
    expect(unrunAmraps(state)).toBe(1)
    expect(workoutProgress(state)).toBe(0)

    state = addRound(state, at(1), 'm:0:0:*:-:work')
    expect(unrunAmraps(state)).toBe(0)

    for (const [id, index] of [
      ['x', 0],
      ['x', 1],
      ['p', 0],
      ['p', 1],
      ['q', 0],
      ['q', 1],
    ] as const) {
      state = toggleEntry(state, at(2), id, index)
    }
    // Everything but the AMRAP, which is over only when its clock is or the user ends it.
    expect(workoutProgress(state)).toBe(86)
  })
})

describe('session loads', () => {
  const routine: Routine = {
    id: 'r',
    name: 'R',
    description: '',
    libraryRoutineId: null,
    blocks: [blk('a', sets(3), [ex('squat', { weightKg: 20 })])],
    createdAt: '',
    updatedAt: '',
  }

  it('applies loads target by target and leaves the rest alone', () => {
    expect(applySessionLoads(routine, {})).toBe(routine)
    const applied = applySessionLoads(routine, { squat: [20, 30, 30] })
    expect(applied.blocks[0]?.exercises[0]?.targets.map((target) => target.weightKg)).toEqual([
      20, 30, 30,
    ])
  })

  it('finds the weights that changed, per round', () => {
    let state = createRun({ ...routine, blocks: routine.blocks }, { readySeconds: 0 })
    expect(changedLoads(state)).toEqual({})
    state = setLoad(state, 'squat', 1, 30)
    state = toggleEntry(state, at(1), 'squat', 1)
    expect(changedLoads(state)).toEqual({ squat: [20, 30, 30] })

    // What the user typed on a set done counts too.
    state = toggleEntry(state, at(2), 'squat', 0)
    state = editEntry(state, 'squat', 0, { weightKg: 25 })
    expect(changedLoads(state).squat).toEqual([25, 30, 30])
  })
})

describe('buildSession', () => {
  it('keeps the sets that were done, as the session ran them', () => {
    let state = make([blk('a', sets(3), [ex('squat', { weightKg: 20, name: 'Squat' })])])
    state = start(state, at(0))
    state = setLoad(state, 'squat', 1, 30)
    state = toggleEntry(state, at(10), 'squat', 0)
    state = toggleEntry(state, at(20), 'squat', 1)
    state = editEntry(state, 'squat', 1, { value: 8 })
    state = rateEntry(state, 'squat', 1, 9)

    const session = buildSession({ run: state, now: at(100), language: 'en' })
    expect(isWorkoutSession(session)).toBe(true)
    expect(session).toMatchObject({
      routineId: 'r',
      routineName: 'Routine',
      durationSeconds: 100,
      startedAt: new Date(at(0)).toISOString(),
      finishedAt: new Date(at(100)).toISOString(),
    })
    expect(session.prescription[0]?.exercises[0]?.targets.map((target) => target.weightKg)).toEqual(
      [20, 30, 30],
    )
    expect(
      session.items.map((item) => [item.roundIndex, item.setIndex, item.exerciseName]),
    ).toEqual([
      [0, 0, 'Squat'],
      [1, 1, 'Squat'],
    ])
    expect(session.items[1]).toMatchObject({
      actual: { value: 8, weightKg: 30, rpe: 9, durationSeconds: null },
      confirmed: true,
      completedAt: new Date(at(20)).toISOString(),
    })
    expect(session.blockTimes).toBeUndefined()
  })

  it('numbers items so that each side and each repeat is its own', () => {
    let state = make([
      blk('a', sets(2), [ex('row', { sides: 'inTurn' })], { repeat: { times: 2, restSeconds: 0 } }),
    ])
    for (let index = 0; index < 8; index += 1) {
      state = toggleEntry(state, at(index + 1), 'row', index)
    }
    const { items } = buildSession({ run: state, now: at(50), language: 'en' })
    expect(items.map((item) => [item.roundIndex, item.setIndex, item.side])).toEqual([
      [0, 0, 'left'],
      [0, 1, 'right'],
      [1, 2, 'left'],
      [1, 3, 'right'],
      [2, 4, 'left'],
      [2, 5, 'right'],
      [3, 6, 'left'],
      [3, 7, 'right'],
    ])
    expect(new Set(items.map((item) => `${item.roundIndex}-${item.setIndex}`)).size).toBe(8)
  })

  it('says how long a hold on the clock was asked for, by exercise', () => {
    const format: Format = {
      kind: 'timed',
      rounds: 1,
      workSeconds: 20,
      restSeconds: 10,
      restBetweenRounds: null,
    }
    const long = { ...ex('b', { metric: 'time', value: null }), workSeconds: 45 }
    let state = make([blk('t', format, [ex('a', { metric: 'time', value: null }), long])])
    state = toggleEntry(start(state, at(0)), at(5), 'a', 0)
    state = toggleEntry(state, at(6), 'b', 0)

    const { items } = buildSession({ run: state, now: at(9), language: 'en' })
    expect(items.map((item) => item.target.value)).toEqual([20, 45])
  })

  it('keeps a value that was null when it was logged, and the range it was asked for', () => {
    let state = make([blk('a', sets(1), [ex('a', { value: { min: 8, max: 12 } })])])
    state = start(state, at(0))
    state = toggleEntry(state, at(5), 'a', 0)
    const [item] = buildSession({ run: state, now: at(9), language: 'en' }).items
    expect(item?.target.value).toEqual({ min: 8, max: 12 })
    expect(item?.actual.value).toBe(8)

    const open = make([blk('b', every(1, 30), [ex('b', { value: null })])])
    const logged = advance(start(open, at(0)), at(30), true).run
    const [away] = buildSession({ run: logged, now: at(31), language: 'en' }).items
    expect(away).toMatchObject({ actual: { value: null }, confirmed: false })
  })

  it('logs the rounds of an AMRAP as items at the bottom of the amount', () => {
    let state = make([
      blk('m', amrap(60), [ex('a', { value: { min: 5, max: 10 } }), ex('b', { sides: 'inTurn' })]),
    ])
    state = start(state, at(0))
    const segment = currentSegment(state)
    if (!segment) throw new Error('no segment')
    state = addRound(addRound(state, at(10), segment.id), at(20), segment.id)

    const { items } = buildSession({ run: state, now: at(30), language: 'en' })
    expect(
      items.map((item) => [item.exerciseName, item.roundIndex, item.setIndex, item.side]),
    ).toEqual([
      ['a', 0, 0, null],
      ['b', 0, 0, 'left'],
      ['b', 0, 1, 'right'],
      ['a', 1, 0, null],
      ['b', 1, 0, 'left'],
      ['b', 1, 1, 'right'],
    ])
    expect(items[0]).toMatchObject({ actual: { value: 5 }, confirmed: true })
  })

  it('saves the time of each repeat of a for-time block', () => {
    let state = make([blk('f', forTime(1), [ex('a')], { repeat: { times: 2, restSeconds: 30 } })])
    state = start(state, at(0))
    state = finishWork(advance(state, at(40), true).run, at(40))
    state = advance(state, at(70), true).run
    state = finishWork(advance(state, at(100), true).run, at(100))

    const session = buildSession({ run: state, now: at(101), language: 'en' })
    expect(session.blockTimes).toEqual({ f: [40, 30] })
    expect(isWorkoutSession(session)).toBe(true)
  })
})

describe('the library', () => {
  /** Plays a run to its end as a user would: Start, Done on what ends with a tap, rounds in AMRAPs. */
  function play(initial: Run): { state: Run; amrapItems: number } {
    let state = initial
    let second = 0
    let amrapItems = 0
    const counted = new Set<string>()
    for (let step = 0; step < 20_000 && state.position; step += 1) {
      const segment = currentSegment(state)
      const phase = runPhase(state, at(second))
      const block = segment && state.routine.blocks.find((item) => item.id === segment.blockId)
      if (phase === 'waiting') {
        state = start(state, at(second))
      } else if (phase === 'work' && block?.format.kind === 'amrap' && segment) {
        if (!counted.has(segment.id)) {
          counted.add(segment.id)
          state = addRound(addRound(state, at(second), segment.id), at(second), segment.id)
          amrapItems +=
            2 * block.exercises.reduce((sum, e) => sum + (e.sides === 'inTurn' ? 2 : 1), 0)
        }
        second += Math.max(1, Math.ceil(remainingSeconds(state, at(second)) ?? 1))
      } else if (phase === 'work' && segment?.ends.by === 'user') {
        second += 7
        state = finishWork(advance(state, at(second), true).run, at(second))
      } else {
        second += Math.max(
          1,
          Math.ceil(leadRemaining(state, at(second)) ?? remainingSeconds(state, at(second)) ?? 1),
        )
      }
      state = advance(state, at(second), true).run
    }
    return { state, amrapItems }
  }

  it('builds a valid session from each of the 88 routines, with one item per entry', () => {
    expect(defaultRoutines).toHaveLength(88)
    for (const routine of defaultRoutines) {
      const blocks = createRoutineFromDefault(routine, 'en').blocks
      const { state, amrapItems } = play(make(blocks, 10))
      expect(state.position, routine.id).toBeNull()

      const session = buildSession({ run: state, now: at(100_000), language: 'en' })
      expect(isWorkoutSession(session), routine.id).toBe(true)
      const entries = totalEntries(session.prescription)
      expect(totalSets(state), routine.id).toBe(entries)
      expect(session.items, routine.id).toHaveLength(entries + amrapItems)
      expect(countDoneSets(state), routine.id).toBe(entries)
      expect(unrunAmraps(state), routine.id).toBe(0)

      // No two items of an exercise look the same to the history.
      const keys = session.items.map(
        (item) => `${item.blockId}|${item.exerciseName}|${item.roundIndex}|${item.setIndex}`,
      )
      expect(new Set(keys).size, routine.id).toBe(keys.length)

      const stats = summarizeSessions([session])
      expect(stats.workouts).toBe(1)
      expect(stats.totalSeconds).toBe(session.durationSeconds)
      expect(stats.totalSeconds, routine.id).toBeGreaterThan(0)
      expect(Number.isFinite(stats.volumeKg), routine.id).toBe(true)
      expect(stats.volumeKg, routine.id).toBeGreaterThanOrEqual(0)
      expect(stats.distanceMeters, routine.id).toBeGreaterThanOrEqual(0)
    }
  })
})
