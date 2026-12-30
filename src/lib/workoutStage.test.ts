// @vitest-environment node
import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { catalogExerciseRef, customExerciseRef } from './routines'
import { advance, createRun, finishWork, pause, start, toggleEntry } from './runClock'
import type { Run } from './runState'
import { workoutSteps } from './workout'
import {
  blockItems,
  blockKind,
  hasFigures,
  stageEntryIndexes,
  stageWords,
  targetText,
  workoutStage,
} from './workoutStage'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

const t = ((key: string, options?: Record<string, unknown>) =>
  options ? `${key} ${JSON.stringify(options)}` : key) as unknown as TFunction

const ex = (
  id: string,
  options: { sides?: Sides; metric?: Target['metric']; value?: Target['value'] } = {},
): Exercise =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    sides: options.sides ?? 'together',
    targets: [
      createTarget({
        metric: options.metric ?? 'reps',
        value: options.value === undefined ? 10 : options.value,
      }),
    ],
  })

const blk = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })

const sets = (rounds: number, rest = 60): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: rest,
})
const timed = (rounds: number, workSeconds = 30, restSeconds = 10): Format => ({
  kind: 'timed',
  rounds,
  workSeconds,
  restSeconds,
  restBetweenRounds: null,
})
const every = (rounds: number, seconds = 60): Format => ({
  kind: 'every',
  rounds,
  seconds,
  per: 'round',
  restBetweenRounds: 0,
})

function make(blocks: Block[], ready = 0): Run {
  return createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: ready },
  )
}

const stageOf = (run: Run, seconds: number) =>
  workoutStage({
    run,
    steps: workoutSteps(run, 'en', (key) => key),
    language: 'en',
    now: at(seconds),
  })

const names = (stage: ReturnType<typeof stageOf>) => stage.items.map((item) => item.name)

describe('workoutStage', () => {
  it('shows the exercise of the set, with no clock while the user counts', () => {
    const run = start(make([blk('a', sets(3), [ex('squat')])]), at(0))
    const stage = stageOf(run, 5)
    expect(stage).toMatchObject({
      state: 'now',
      round: { number: 1, total: 3 },
      clock: null,
      side: null,
      step: { key: 'squat', index: 0 },
    })
    expect(names(stage)).toEqual(['squat'])
    expect(stage.next?.items.map((item) => item.name)).toEqual(['squat'])
  })

  it('shows what comes next while resting, also when it is another exercise', () => {
    let run = start(make([blk('a', sets(2), [ex('squat'), ex('row')])]), at(0))
    run = finishWork(run, at(5))
    expect(names(stageOf(run, 6))).toEqual(['row'])

    const resting = start(make([blk('a', sets(2, 45), [ex('squat')])]), at(0))
    const rest = stageOf(finishWork(resting, at(5)), 20)
    expect(rest).toMatchObject({
      state: 'next',
      round: { number: 2, total: 2 },
      clock: { kind: 'rest', seconds: 45 - 15, running: true },
    })
    expect(names(rest)).toEqual(['squat'])
  })

  it('is over as soon as the last window has its work done', () => {
    const run = start(make([blk('a', every(1, 60), [ex('squat')])]), at(0))
    const stage = stageOf(finishWork(run, at(10)), 20)
    expect(stage.state).toBe('done')
    expect(stage.clock).toBeNull()
  })

  it('says how long a hold on the clock is, and leaves an interval to its clock', () => {
    const open = { metric: 'time', value: null } as const
    const valueOf = (id: string) => {
      const block = blk('t', timed(3, 20, 10), [
        createExercise({ ref: catalogExerciseRef(id), targets: [createTarget(open)] }),
      ])
      return blockItems(block, 'en')[0]?.target.value
    }

    expect(valueOf('copenhagen-plank')).toBe(20)
    expect(valueOf('running')).toBeNull()
  })

  it('goes with a timed block station by station, and side by side', () => {
    const run = start(
      make([blk('t', timed(1, 30, 10), [ex('plank', { sides: 'inTurn' }), ex('squat')])]),
      at(0),
    )
    const first = stageOf(run, 10)
    expect(first).toMatchObject({
      state: 'now',
      side: 'left',
      clock: { kind: 'remaining', seconds: 20, running: true },
    })
    expect(names(first)).toEqual(['plank'])
    expect(first.next?.side).toBe('right')

    const change = stageOf(advance(run, at(31), true).run, 31)
    expect(change).toMatchObject({
      state: 'next',
      side: 'right',
      clock: { kind: 'getReady', seconds: 4 },
    })

    const right = stageOf(advance(run, at(40), true).run, 40)
    expect(right).toMatchObject({
      state: 'now',
      side: 'right',
      clock: { kind: 'remaining', seconds: 25 },
    })

    const rest = stageOf(advance(run, at(70), true).run, 70)
    expect(rest).toMatchObject({ state: 'next', clock: { kind: 'rest', seconds: 5 } })
    expect(names(rest)).toEqual(['squat'])
    expect(rest.side).toBeNull()
  })

  it('shows the exercises of a window, and its rest after Done', () => {
    const run = start(make([blk('e', every(2, 60), [ex('a'), ex('b')])]), at(0))
    const working = stageOf(run, 15)
    expect(names(working)).toEqual(['a', 'b'])
    expect(working).toMatchObject({
      state: 'now',
      round: { number: 1, total: 2 },
      clock: { kind: 'remaining', seconds: 45 },
    })

    const rested = stageOf(finishWork(run, at(20)), 25)
    expect(rested).toMatchObject({
      state: 'next',
      round: { number: 2, total: 2 },
      clock: { kind: 'rest', seconds: 35 },
    })
    expect(names(rested)).toEqual(['a', 'b'])
  })

  it('counts a countdown into work, about that work', () => {
    const run = start(make([blk('t', timed(2, 30, 0), [ex('squat')])], 10), at(0))
    // A setup comes first, which waits for Start; the press made it a countdown.
    const stage = stageOf(run, 4)
    expect(stage).toMatchObject({ state: 'next', clock: { kind: 'getReady', seconds: 6 } })
    expect(names(stage)).toEqual(['squat'])
  })

  it('shows the length of what waits for Start, not running', () => {
    const run = make([blk('t', timed(2, 30, 0), [ex('squat')])], 10)
    expect(stageOf(run, 0)).toMatchObject({
      state: 'now',
      clock: { kind: 'remaining', seconds: 30, running: false },
    })
  })

  it('shows the whole list against the clock, with the time that ran', () => {
    const run = start(
      make([blk('f', { kind: 'forTime', rounds: 3, capSeconds: null }, [ex('a'), ex('b')])]),
      at(0),
    )
    const stage = stageOf(run, 42.6)
    expect(names(stage)).toEqual(['a', 'b'])
    expect(stage).toMatchObject({ round: null, clock: { kind: 'elapsed', seconds: 42 } })
    expect(stageWords(stage, t)).toEqual({ title: 'workout.forTime', detail: '' })
    expect(stageEntryIndexes(stage)).toEqual([])
  })

  it('counts an AMRAP down', () => {
    const run = start(make([blk('m', { kind: 'amrap', seconds: 300 }, [ex('a')])]), at(0))
    const stage = stageOf(run, 100)
    expect(stage).toMatchObject({
      step: null,
      round: null,
      clock: { kind: 'remaining', seconds: 200 },
    })
    expect(stageWords(stage, t).detail).toBe('workout.amrap')
  })

  it('keeps the clock of a pause where it was', () => {
    const run = pause(start(make([blk('t', timed(1, 30, 0), [ex('squat')])]), at(0)), at(10))
    expect(stageOf(run, 100).clock).toMatchObject({ kind: 'remaining', seconds: 20 })
  })

  it('knows when there is nothing to show', () => {
    let run = start(make([blk('a', sets(1), [ex('squat')])]), at(0))
    run = toggleEntry(run, at(5), 'squat', 0)
    expect(stageOf(run, 6)).toMatchObject({ state: 'done', items: [], block: null, clock: null })
    expect(stageWords(stageOf(run, 6), t).title).toBe('workout.allDone')
  })
})

describe('what the stage says', () => {
  it('names the exercise, with its side and set', () => {
    const run = start(make([blk('a', sets(3), [ex('row', { sides: 'inTurn' })])]), at(0))
    expect(stageWords(stageOf(run, 1), t)).toEqual({
      title: 'row',
      detail: 'workout.sides.left · workout.set 1 / 3',
    })
  })

  it('calls a station of a circuit by its name and the round', () => {
    const run = start(make([blk('t', timed(2), [ex('a'), ex('b')])]), at(0))
    expect(stageWords(stageOf(run, 1), t)).toEqual({ title: 'a', detail: 'workout.round 1 / 2' })
  })

  it('lists the targets of the exercises of a block, with the figures there are', () => {
    const block = blk('e', every(1), [ex('a'), ex('b')])
    expect(blockItems(block, 'en').map((item) => item.name)).toEqual(['a', 'b'])
    expect(hasFigures(stageOf(start(make([block]), at(0)), 1))).toBe(true)
    expect(hasFigures(stageOf(start(make([blk('a', sets(1), [ex('x')])]), at(0)), 1))).toBe(false)
  })

  it('finds the entries the work covers for the one exercise on screen', () => {
    const run = start(make([blk('a', sets(2), [ex('row', { sides: 'inTurn' })])]), at(0))
    // Each side is a set of its own, with its own entry.
    expect(stageEntryIndexes(stageOf(run, 1))).toEqual([0])
    const window = start(make([blk('e', every(2), [ex('row', { sides: 'inTurn' })])]), at(0))
    expect(stageEntryIndexes(stageOf(window, 1))).toEqual([0, 1])
  })
})

describe('targetText', () => {
  const unit = 'kg' as const
  const tt = (target: Partial<Target>, options = {}, sides: Sides = 'together') =>
    targetText(createExercise({ sides, targets: [createTarget(target)] }), t, unit, options)

  it('writes a number, a range, an open amount and a weight', () => {
    expect(tt({ value: 12 })).toBe('workout.repCount {"count":12}')
    expect(tt({ value: { min: 8, max: 12 } })).toContain('8–12')
    expect(tt({ value: { min: 5, max: null } }, { short: true })).toBe('×5+')
    expect(tt({ value: null })).toBe('')
    expect(tt({ metric: 'time', value: 30 })).toBe('30 s')
    expect(tt({ value: 5, weightKg: 20 }, { short: true })).toBe('×5 · 20 kg')
  })

  it('adds the target effort after the weight, but not under a small figure', () => {
    expect(tt({ value: 5, weightKg: 20, rpe: 8 })).toBe(
      'workout.repCount {"count":5} · 20 kg · workout.targetEffort {"value":8}',
    )
    expect(tt({ value: 5, rpe: 8 }, { short: true })).toBe('×5')
    expect(tt({ value: 5 })).not.toContain('targetEffort')
  })

  it('says per side unless a side is being worked, and reads the round', () => {
    expect(tt({ value: 5 }, {}, 'inTurn')).toContain('routines.perSide')
    expect(tt({ value: 5 }, { side: 'left' }, 'inTurn')).not.toContain('routines.perSide')
    const exercise = createExercise({
      targets: [createTarget({ value: 10 }), createTarget({ value: 8 })],
    })
    expect(targetText(exercise, t, unit, { round: 1, short: true })).toBe('×8')
    expect(targetText(exercise, t, unit, { hideValue: true })).toBe('')
  })
})

describe('blockKind', () => {
  const kindOf = (format: Format, count: number) =>
    blockKind(
      blk(
        'b',
        format,
        Array.from({ length: count }, (_, index) => ex(`e${index}`)),
      ),
      (key) => key,
    )

  it('calls the sets of one exercise nothing, with or without a clock', () => {
    expect([sets(3), timed(3), every(4, 90), every(10)].map((format) => kindOf(format, 1))).toEqual(
      [null, null, null, null],
    )
  })

  it('tells an EMOM from a circuit with a clock per round', () => {
    expect(kindOf(every(10, 60), 2)).toBe('workout.emom')
    expect(kindOf(every(3, 180), 2)).toBe('workout.circuit')
    expect(kindOf(sets(3), 2)).toBe('workout.circuit')
  })
})
