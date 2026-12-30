import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Amount, Block, Exercise, Format } from './blockModel'
import { withRounds } from './blockRounds'
import {
  amountKind,
  type AmountKind,
  intervalWork,
  isClockHold,
  numberFor,
  schemeOf,
  setsRest,
  withIntervalWork,
  withAmountKind,
  withMetric,
  withNumber,
  withOwnPace,
  withRestMode,
  withRoundClock,
  withSameTargets,
  withScheme,
  withSetsRest,
} from './editorBlock'
import { exerciseAmount } from './exerciseAmount'
import { catalogExerciseRef, customExerciseRef } from './routines'

const untilDone = (rounds = 3, rest = 90): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: rest,
})

/** An exercise with everything the editor does not show filled in. */
const rich = (): Exercise =>
  createExercise({
    id: 'e',
    ref: customExerciseRef('Squat', 'Slow'),
    sides: 'inTurn',
    note: 'Pause at the bottom',
    workSeconds: 40,
    warmup: [{ value: 5, weightKg: 20 }],
    targets: [createTarget({ value: { min: 8, max: 12 }, weightKg: 60, rpe: 8 })],
  })

const sets = (format: Format, exercise = rich()): Block =>
  createBlock(format, {
    id: 'b',
    exercises: [exercise],
    repeat: { times: 2, restSeconds: 30 },
    readySeconds: 12,
  })

describe('amounts', () => {
  it('turns a range into its top, an open amount into the catalog value, and keeps the rest', () => {
    const exercise = rich()
    const [target] = withNumber(exercise).targets
    expect(target).toMatchObject({ value: 12, weightKg: 60, rpe: 8 })

    const open = createExercise({
      ref: catalogExerciseRef('push-up'),
      targets: [createTarget({ value: { min: 5, max: null } })],
    })
    expect(withNumber(open).targets[0]?.value).toBe(5)
    expect(numberFor({ ref: catalogExerciseRef('push-up') }, 'reps', null)).toEqual(
      expect.any(Number),
    )
    expect(numberFor({ ref: customExerciseRef('Sled') }, 'distance', null)).toBe(100)
  })

  it('makes one target of a target per round, the first', () => {
    const exercise = createExercise({
      targets: [createTarget({ value: 5 }), createTarget({ value: 3 }), createTarget({ value: 1 })],
    })
    expect(withSameTargets(exercise).targets.map((target) => target.value)).toEqual([5])
  })

  it('knows a hold on the clock, and keeps it open when its metric changes', () => {
    const timed: Format = {
      kind: 'timed',
      rounds: 3,
      workSeconds: 30,
      restSeconds: 10,
      restBetweenRounds: null,
    }
    const hold = createExercise({ targets: [createTarget({ metric: 'time', value: null })] })
    expect(isClockHold(timed, hold)).toBe(true)
    expect(isClockHold(untilDone(), hold)).toBe(false)
    expect(withMetric(timed, hold, 'time').targets[0]?.value).toBeNull()
    expect(withMetric(untilDone(), rich(), 'distance').targets[0]).toMatchObject({
      metric: 'distance',
      value: { min: 8, max: 12 },
    })
  })

  it('reads the number a stepper moves: the top of a range, the work of a hold', () => {
    const timed: Format = {
      kind: 'timed',
      rounds: 3,
      workSeconds: 45,
      restSeconds: 10,
      restBetweenRounds: null,
    }
    const hold = createExercise({ targets: [createTarget({ metric: 'time', value: null })] })
    expect(exerciseAmount(createBlock(timed, { exercises: [hold] }), hold)).toBe(45)
    expect(exerciseAmount(sets(untilDone()), rich())).toBe(12)
    const open = createExercise({ targets: [createTarget({ value: null })] })
    expect(exerciseAmount(sets(untilDone()), open)).toBeNull()
  })
})

describe('rest of a block of sets', () => {
  it('moves between rest after each set and a new set every so often, keeping everything else', () => {
    const block = sets(untilDone(4, 90))
    const windowed = withRestMode(block, 'every')

    expect(windowed.format).toMatchObject({ kind: 'every', rounds: 4 })
    expect(windowed.exercises).toEqual(block.exercises)
    expect(windowed.repeat).toEqual(block.repeat)
    expect(windowed.readySeconds).toBe(12)
    if (windowed.format.kind !== 'every') {
      throw new Error('expected a window')
    }
    // The set and its rest fit in the window.
    expect(windowed.format.seconds).toBeGreaterThanOrEqual(90)

    const back = withRestMode(windowed, 'rest')
    expect(back.format).toMatchObject({ kind: 'untilDone', rounds: 4 })
    expect(back.exercises).toEqual(block.exercises)
  })

  it('does nothing when the block already rests that way', () => {
    const block = sets(untilDone())
    expect(withRestMode(block, 'rest')).toBe(block)
  })

  it('sets the rest after each set in whatever format it is', () => {
    expect(setsRest(withSetsRest(untilDone(), 45))).toBe(45)
    expect(setsRest(withSetsRest({ kind: 'amrap', seconds: 600 }, 45))).toBe(0)
  })

  it('turns rounds into rounds on the clock and back', () => {
    const block = createBlock(untilDone(3, 60), {
      exercises: [rich(), createExercise()],
      readySeconds: 7,
    })
    const clocked = withRoundClock(block)
    expect(clocked.format).toMatchObject({ kind: 'every', rounds: 3 })
    expect(clocked.readySeconds).toBe(7)
    expect(withOwnPace(clocked).format).toMatchObject({ kind: 'untilDone', rounds: 3 })
    expect(withRoundClock(clocked)).toBe(clocked)
  })
})

describe('ladder', () => {
  it('gives every exercise a target for each amount, keeping its weight', () => {
    const [exercise] = withScheme([rich()], [21, 15, 9])
    expect(exercise?.targets.map((target) => target.value)).toEqual([21, 15, 9])
    expect(exercise?.targets.every((target) => target.weightKg === 60)).toBe(true)
    expect(exercise && schemeOf(exercise)).toEqual([21, 15, 9])
  })

  it('has no scheme to type when a round holds a range', () => {
    expect(schemeOf(rich())).toBeNull()
  })
})

describe('interval', () => {
  it('moves between time on the clock and a distance to cover', () => {
    const block = createBlock(
      { kind: 'timed', rounds: 6, workSeconds: 60, restSeconds: 30, restBetweenRounds: null },
      {
        id: 'i',
        exercises: [
          createExercise({
            note: 'Easy',
            targets: [createTarget({ metric: 'time', value: null })],
          }),
        ],
        repeat: { times: 2, restSeconds: 60 },
      },
    )
    expect(intervalWork(block)).toBe('time')

    const far = withIntervalWork(block, 'distance')
    expect(intervalWork(far)).toBe('distance')
    expect(far.format).toMatchObject({ kind: 'untilDone', rounds: 6, restBetweenRounds: 30 })
    expect(far.exercises[0]).toMatchObject({ note: 'Easy', targets: [{ metric: 'distance' }] })
    expect(far.repeat).toEqual(block.repeat)

    const near = withIntervalWork(far, 'time')
    expect(near.format).toMatchObject({ kind: 'timed', rounds: 6, restSeconds: 30 })
    expect(near.exercises[0]?.targets[0]).toMatchObject({ metric: 'time', value: null })
  })
})

describe('rounds', () => {
  it('keeps one target as it is', () => {
    const block = withRounds(sets(untilDone(3)), 5)
    expect(block.format).toMatchObject({ rounds: 5 })
    expect(block.exercises[0]?.targets).toHaveLength(1)
  })

  it('gives a new round a copy of the last target and drops the ones past the end', () => {
    const exercise = createExercise({
      targets: [createTarget({ value: 5, weightKg: 80 }), createTarget({ value: 3, weightKg: 90 })],
    })
    const block = createBlock(untilDone(2), { exercises: [exercise] })

    const more = withRounds(block, 4).exercises[0]?.targets
    expect(more?.map((target) => [target.value, target.weightKg])).toEqual([
      [5, 80],
      [3, 90],
      [3, 90],
      [3, 90],
    ])
    expect(withRounds(withRounds(block, 4), 2).exercises[0]?.targets).toHaveLength(2)
  })

  it('keeps repeat, notes and effort, and leaves an AMRAP alone', () => {
    const block = withRounds(sets(untilDone(3)), 6)
    expect(block.repeat).toEqual({ times: 2, restSeconds: 30 })
    expect(block.readySeconds).toBe(12)
    expect(block.exercises[0]).toMatchObject({
      note: 'Pause at the bottom',
      workSeconds: 40,
      sides: 'inTurn',
      targets: [{ value: { min: 8, max: 12 }, rpe: 8 }],
    })

    const amrap = createBlock({ kind: 'amrap', seconds: 600 })
    expect(withRounds(amrap, 4)).toBe(amrap)
  })
})

describe('amount kinds', () => {
  const squat = createExercise({ ref: customExerciseRef('Squat') })
  const kind = (value: Amount, to: AmountKind, metric: 'reps' | 'time' = 'reps') =>
    withAmountKind(squat, metric, value, to)

  it('tells the four kinds apart', () => {
    expect(amountKind(10)).toBe('exact')
    expect(amountKind({ min: 8, max: 12 })).toBe('range')
    expect(amountKind({ min: 5, max: null })).toBe('atLeast')
    expect(amountKind(null)).toBe('open')
  })

  it('makes an exact amount of the top of a range, the start of an at least, or a default', () => {
    expect(kind({ min: 8, max: 12 }, 'exact')).toBe(12)
    expect(kind({ min: 5, max: null }, 'exact')).toBe(5)
    expect(kind(null, 'exact')).toBe(10)
    expect(kind(7, 'exact')).toBe(7)
  })

  it('makes a range from a number: 8 to 10 for reps, else the number twice', () => {
    expect(kind(10, 'range')).toEqual({ min: 8, max: 10 })
    expect(kind(1, 'range')).toEqual({ min: 1, max: 1 })
    expect(kind(40, 'range', 'time')).toEqual({ min: 40, max: 40 })
    expect(kind(null, 'range')).toEqual({ min: 8, max: 10 })
    expect(kind({ min: 5, max: null }, 'range')).toEqual({ min: 5, max: 5 })
    expect(kind({ min: 8, max: 12 }, 'range')).toEqual({ min: 8, max: 12 })
  })

  it('makes an at least and an open amount', () => {
    expect(kind(10, 'atLeast')).toEqual({ min: 10, max: null })
    expect(kind({ min: 8, max: 12 }, 'atLeast')).toEqual({ min: 8, max: null })
    expect(kind(null, 'atLeast')).toEqual({ min: 10, max: null })
    expect(kind(10, 'open')).toBeNull()
    expect(kind({ min: 8, max: null }, 'open')).toBeNull()
  })

  it('never makes a range that ends below its start or reps below one', () => {
    for (const value of [1, 2, 3, 10, 100, null, { min: 1, max: 4 }, { min: 9, max: null }]) {
      const range = kind(value, 'range')
      expect(range).toEqual(expect.objectContaining({ min: expect.any(Number) }))
      if (typeof range === 'object' && range !== null && range.max !== null) {
        expect(range.min).toBeLessThanOrEqual(range.max)
        expect(range.min).toBeGreaterThanOrEqual(1)
      }
    }
  })
})
