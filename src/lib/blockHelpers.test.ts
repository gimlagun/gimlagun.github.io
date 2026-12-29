// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  assertNever,
  amountBottom,
  blockIsEmpty,
  blockOccurrences,
  blockSideUnits,
  blockTotalEntries,
  createFormat,
  exerciseCount,
  formatKinds,
  totalEntries,
  amountTop,
  bodySides,
  countedSets,
  createBlock,
  createExercise,
  createTarget,
  entryCount,
  entryIndex,
  entryPosition,
  exerciseSides,
  formatRounds,
  normalizeTargets,
  restAfterRound,
  targetForRound,
  timedRoundSeconds,
  workSecondsOf,
} from './blockHelpers'
import type { Format } from './blockModel'
import { isBlock } from './blockValidation'

const untilDone = (rounds: number, restBetweenRounds: number): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds,
})

describe('factories', () => {
  it('creates defaults', () => {
    expect(createTarget()).toEqual({ metric: 'reps', value: 10, weightKg: null, rpe: null })
    const exercise = createExercise()
    expect(exercise).toMatchObject({ sides: 'together', note: '', warmup: [], workSeconds: null })
    expect(exercise.ref).toMatchObject({ source: 'custom', name: '' })
    const block = createBlock(untilDone(3, 60))
    expect(block.exercises).toHaveLength(1)
    expect(block.repeat).toEqual({ times: 1, restSeconds: 0 })
    expect(block.readySeconds).toBeNull()
  })
})

describe('format helpers', () => {
  it('adds up a round on the clock: own times, both sides, the change and the rests between', () => {
    const format: Format = {
      kind: 'timed',
      rounds: 2,
      workSeconds: 40,
      restSeconds: 10,
      restBetweenRounds: 5,
    }
    const exercises = [
      createExercise(),
      createExercise({ sides: 'inTurn', workSeconds: 20 }),
      createExercise(),
    ]

    // 40 + 10 + (20 + 5 + 20) + 10 + 40, without the rest after the round.
    expect(timedRoundSeconds(createBlock(format, { exercises }))).toBe(145)
    expect(timedRoundSeconds(createBlock(untilDone(3, 60), { exercises }))).toBe(0)
  })

  it('reads rounds and rests', () => {
    expect(formatRounds({ kind: 'amrap', seconds: 60 })).toBeNull()
    expect(formatRounds(untilDone(4, 0))).toBe(4)
    expect(
      restAfterRound({
        kind: 'timed',
        rounds: 2,
        workSeconds: 20,
        restSeconds: 10,
        restBetweenRounds: null,
      }),
    ).toBe(10)
    expect(
      restAfterRound({
        kind: 'timed',
        rounds: 2,
        workSeconds: 20,
        restSeconds: 10,
        restBetweenRounds: 45,
      }),
    ).toBe(45)
    expect(restAfterRound(untilDone(2, 90))).toBe(90)
    expect(restAfterRound({ kind: 'forTime', rounds: 2, capSeconds: null })).toBe(0)
    const timed = {
      kind: 'timed' as const,
      rounds: 1,
      workSeconds: 30,
      restSeconds: 0,
      restBetweenRounds: null,
    }
    expect(workSecondsOf(timed, createExercise({ workSeconds: 45 }))).toBe(45)
    expect(workSecondsOf(timed, createExercise())).toBe(30)
  })

  it('reads amounts', () => {
    expect(amountTop(5)).toBe(5)
    expect(amountTop({ min: 5, max: 8 })).toBe(8)
    expect(amountTop({ min: 5, max: null })).toBe(5)
    expect(amountTop(null)).toBeNull()
    expect(amountBottom({ min: 5, max: 8 })).toBe(5)
    expect(amountBottom(7)).toBe(7)
    expect(amountBottom(null)).toBeNull()
  })
})

describe('targets and sides', () => {
  it('picks the target of a round', () => {
    const a = createTarget({ value: 5 })
    const b = createTarget({ value: 8 })
    const exercise = createExercise({ targets: [a, b] })
    expect(targetForRound(exercise, 0)).toBe(a)
    expect(targetForRound(exercise, 1)).toBe(b)
    expect(targetForRound(exercise, 5)).toBe(b)
  })

  it('counts sides', () => {
    expect(exerciseSides({ sides: 'inTurn' })).toBe(2)
    expect(exerciseSides({ sides: 'alternating' })).toBe(1)
    expect(exerciseSides({ sides: 'together' })).toBe(1)
    expect(bodySides({ sides: 'together' })).toBe(1)
    expect(bodySides({ sides: 'inTurn' })).toBe(2)
    expect(bodySides({ sides: 'alternating' })).toBe(2)
  })

  it('normalizes targets', () => {
    const a = createTarget({ value: 5 })
    const b = createTarget({ value: 8 })
    expect(normalizeTargets(createExercise({ targets: [a, b, a] }), 2).targets).toEqual([a, b])
    expect(normalizeTargets(createExercise({ targets: [a, b] }), 3).targets).toEqual([a, b, b])
    expect(normalizeTargets(createExercise({ targets: [a, { ...a }] }), 2).targets).toEqual([a])
    expect(normalizeTargets(createExercise({ targets: [a] }), 4).targets).toEqual([a])
  })
})

describe('entries', () => {
  const exercise = createExercise({ sides: 'inTurn' })
  const block = createBlock(untilDone(3, 0), {
    exercises: [exercise],
    repeat: { times: 2, restSeconds: 30 },
  })

  it('counts entries', () => {
    expect(entryCount(block, exercise)).toBe(12)
    expect(entryCount(createBlock({ kind: 'amrap', seconds: 60 }), exercise)).toBe(0)
  })

  it('orders by repeat, round and side, and inverts', () => {
    expect(entryPosition(block, exercise, 0)).toEqual({ repeat: 0, round: 0, side: 'left' })
    expect(entryPosition(block, exercise, 1)).toEqual({ repeat: 0, round: 0, side: 'right' })
    expect(entryPosition(block, exercise, 5)).toEqual({ repeat: 0, round: 2, side: 'right' })
    expect(entryPosition(block, exercise, 6)).toEqual({ repeat: 1, round: 0, side: 'left' })
    for (let index = 0; index < entryCount(block, exercise); index += 1) {
      expect(entryIndex(block, exercise, entryPosition(block, exercise, index))).toBe(index)
    }
  })
})

describe('countedSets', () => {
  it('counts rounds times repeats', () => {
    const exercise = createExercise()
    const block = createBlock(untilDone(4, 90), {
      exercises: [exercise],
      repeat: { times: 2, restSeconds: 0 },
    })
    expect(countedSets(block, exercise)).toBe(8)
  })

  it('counts a short-rest single exercise as one set per repeat', () => {
    const exercise = createExercise()
    const block = createBlock(untilDone(4, 10), {
      exercises: [exercise],
      repeat: { times: 3, restSeconds: 60 },
    })
    expect(countedSets(block, exercise)).toBe(3)
    const timed = createBlock(
      { kind: 'timed', rounds: 5, workSeconds: 20, restSeconds: 10, restBetweenRounds: null },
      { exercises: [exercise] },
    )
    expect(countedSets(timed, exercise)).toBe(1)
  })

  it('does not cluster several exercises, and counts no amrap', () => {
    const [a, b] = [createExercise(), createExercise()]
    expect(countedSets(createBlock(untilDone(4, 0), { exercises: [a, b] }), a)).toBe(4)
    expect(countedSets(createBlock({ kind: 'amrap', seconds: 60 }), a)).toBe(0)
  })
})

describe('totals and labels of blocks', () => {
  const inTurn = createExercise({ sides: 'inTurn' })
  const together = createExercise()

  it('creates a valid format of every kind, with the values a new block starts from', () => {
    expect(formatKinds).toEqual(['untilDone', 'timed', 'every', 'amrap', 'forTime'])
    for (const kind of formatKinds) {
      expect(createFormat(kind).kind).toBe(kind)
      expect(isBlock(createBlock(createFormat(kind)))).toBe(true)
    }
  })

  it('counts the entries of a block: rounds, repeats and both sides', () => {
    const block = createBlock(untilDone(3, 60), {
      exercises: [together, inTurn],
      repeat: { times: 2, restSeconds: 0 },
    })
    expect(blockOccurrences(block)).toBe(6)
    expect(blockSideUnits(block)).toBe(3)
    expect(blockTotalEntries(block)).toBe(6 + 12)
    expect(blockTotalEntries(createBlock({ kind: 'amrap', seconds: 60 }))).toBe(0)
    expect(blockOccurrences(createBlock({ kind: 'amrap', seconds: 60 }))).toBe(0)
  })

  it('totals a routine and a session from the same blocks', () => {
    const blocks = [
      createBlock(untilDone(3, 60), { exercises: [together] }),
      createBlock({ kind: 'forTime', rounds: 2, capSeconds: null }, { exercises: [inTurn] }),
      createBlock({ kind: 'amrap', seconds: 600 }),
    ]
    expect(totalEntries(blocks)).toBe(3 + 4)
    expect(totalEntries([])).toBe(0)
  })

  it('knows an empty block and counts the exercises of all of them', () => {
    expect(blockIsEmpty(createBlock(untilDone(1, 0), { exercises: [] }))).toBe(true)
    expect(blockIsEmpty(createBlock(untilDone(1, 0)))).toBe(false)
    expect(
      exerciseCount([
        createBlock(untilDone(1, 0), { exercises: [together, inTurn] }),
        createBlock(untilDone(1, 0), { exercises: [] }),
        createBlock(untilDone(1, 0)),
      ]),
    ).toBe(3)
  })

  it('refuses a case that cannot happen', () => {
    expect(() => assertNever('tabata' as never)).toThrow('Unhandled case')
  })
})
