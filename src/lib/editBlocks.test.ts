import { describe, expect, it } from 'vitest'
import { circuitBlock, setsBlock } from '@/data/defaultRoutines/build'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Block, Exercise } from './blockModel'
import { MAX_SETS } from './limits'
import { catalogExerciseRef } from './routines'
import { editBlocks, type BlockEdit } from './swapExercise'

const reps = (id: string, value = 8): Exercise =>
  createExercise({
    ref: catalogExerciseRef(id),
    targets: [createTarget({ metric: 'reps', value })],
  })

const hold = (id: string, value = 30): Exercise =>
  createExercise({
    ref: catalogExerciseRef(id),
    targets: [createTarget({ metric: 'time', value })],
  })

const untilDone = (exercises: Exercise[], rounds = 3): Block =>
  createBlock(
    { kind: 'untilDone', rounds, restBetweenExercises: 0, restBetweenRounds: 90 },
    { exercises },
  )

const forTime = (exercises: Exercise[], rounds = 4): Block =>
  createBlock({ kind: 'forTime', rounds, capSeconds: null }, { exercises })

const rounds = (block: Block | undefined) =>
  block && block.format.kind !== 'amrap' ? block.format.rounds : null

function apply(blocks: Block[], ...edits: BlockEdit[]): Block[] {
  return edits.reduce((current, edit) => editBlocks(current, edit), blocks)
}

describe('editBlocks', () => {
  it('changes the rounds of a block, of whatever format', () => {
    const blocks = [
      untilDone([reps('push-up')], 3),
      createBlock({
        kind: 'timed',
        rounds: 2,
        workSeconds: 20,
        restSeconds: 10,
        restBetweenRounds: null,
      }),
      createBlock({ kind: 'every', rounds: 5, seconds: 60, per: 'round', restBetweenRounds: 0 }),
      forTime([reps('push-up')], 4),
    ]
    const next = apply(
      blocks,
      { blockIndex: 0, sets: 5 },
      { blockIndex: 1, sets: 3 },
      { blockIndex: 2, sets: 6 },
      { blockIndex: 3, sets: 1 },
    )

    expect(next.map(rounds)).toEqual([5, 3, 6, 1])
  })

  it('changes the repeats instead of the rounds when there are some', () => {
    const block = { ...untilDone([reps('push-up')], 4), repeat: { times: 3, restSeconds: 60 } }
    const next = apply([block], { blockIndex: 0, sets: 2 })[0]

    expect(next?.repeat).toEqual({ times: 2, restSeconds: 60 })
    expect(rounds(next)).toBe(4)
  })

  it('leaves an amrap, whose rounds are open, alone', () => {
    const blocks = [createBlock({ kind: 'amrap', seconds: 600 })]
    expect(editBlocks(blocks, { blockIndex: 0, sets: 4 })).toBe(blocks)
  })

  it('gives a new round the last target, and takes the target of a round that goes', () => {
    const lift = {
      ...reps('back-squat'),
      targets: [
        createTarget({ value: 5, weightKg: 100 }),
        createTarget({ value: 3, weightKg: 110 }),
      ],
    }
    const blocks = [untilDone([lift], 2)]
    const more = apply(blocks, { blockIndex: 0, sets: 4 })[0]
    expect(more?.exercises[0]?.targets.map((target) => target.value)).toEqual([5, 3, 3, 3])

    const fewer = apply(blocks, { blockIndex: 0, sets: 1 })[0]
    expect(fewer?.exercises[0]?.targets.map((target) => target.value)).toEqual([5])
  })

  it('changes the target of one exercise', () => {
    const blocks = [untilDone([reps('push-up'), reps('back-squat')])]
    const next = editBlocks(blocks, { blockIndex: 0, exerciseIndex: 1, value: 12 })[0]

    expect(next?.exercises.map((exercise) => exercise.targets[0]?.value)).toEqual([8, 12])
  })

  it('moves every target of a ladder by the same step', () => {
    const ladder = createBlock(
      { kind: 'forTime', rounds: 3, capSeconds: null },
      {
        exercises: [
          {
            ...reps('push-up'),
            targets: [21, 15, 9].map((value) => createTarget({ value })),
          },
        ],
      },
    )
    const next = editBlocks([ladder], { blockIndex: 0, exerciseIndex: 0, value: 20 })[0]

    expect(next?.exercises[0]?.targets.map((target) => target.value)).toEqual([20, 14, 8])
  })

  it('moves both ends of a range, and fills an open amount', () => {
    const ranged = untilDone([
      { ...reps('push-up'), targets: [createTarget({ value: { min: 8, max: 12 } })] },
    ])
    const moved = editBlocks([ranged], { blockIndex: 0, exerciseIndex: 0, value: 14 })[0]
    expect(moved?.exercises[0]?.targets[0]?.value).toEqual({ min: 10, max: 14 })

    const open = untilDone([{ ...reps('push-up'), targets: [createTarget({ value: null })] }])
    const filled = editBlocks([open], { blockIndex: 0, exerciseIndex: 0, value: 6 })[0]
    expect(filled?.exercises[0]?.targets[0]?.value).toBe(6)
  })

  it('clamps amounts to 1 and the limits', () => {
    const blocks = [untilDone([reps('push-up')])]
    const low = editBlocks(blocks, { blockIndex: 0, sets: 0 })[0]
    const high = editBlocks(blocks, { blockIndex: 0, sets: 5000 })[0]
    const zero = editBlocks(blocks, { blockIndex: 0, exerciseIndex: 0, value: -4 })[0]

    expect(rounds(low)).toBe(1)
    expect(rounds(high)).toBe(MAX_SETS)
    expect(zero?.exercises[0]?.targets[0]?.value).toBe(1)
  })

  it('ignores edits that point nowhere or change nothing', () => {
    const blocks = [untilDone([reps('push-up')])]
    expect(editBlocks(blocks, { blockIndex: 4, sets: 2 })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, exerciseIndex: 2, value: 2 })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, exerciseIndex: 2, remove: true })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, sets: 3 })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, exerciseIndex: 0, value: 8 })).toBe(blocks)
  })

  it('keeps the window of timed sets when sets change, and back', () => {
    const block = setsBlock(reps('push-up'), 3, 90)
    const one = apply([block], { blockIndex: 0, sets: 1 })[0]

    expect(one?.format).toMatchObject({ kind: 'every', rounds: 1 })
    expect(one?.format).toMatchObject({ seconds: (block.format as { seconds: number }).seconds })
    expect(apply(one ? [one] : [], { blockIndex: 0, sets: 3 })).toEqual([block])
  })

  it('moves the window of timed sets with the work and returns to it', () => {
    const block = setsBlock(reps('push-up', 10), 3, 60)
    const more = apply([block], { blockIndex: 0, exerciseIndex: 0, value: 40 })[0]
    if (block.format.kind !== 'every' || more?.format.kind !== 'every') {
      throw new Error('every expected')
    }

    expect(more.format.seconds).toBeGreaterThan(block.format.seconds)
    expect(apply([more], { blockIndex: 0, exerciseIndex: 0, value: 10 })).toEqual([block])
  })

  it('times a hold by its work', () => {
    const block = setsBlock(hold('plank', 30), 3, 60)
    const longer = apply([block], { blockIndex: 0, exerciseIndex: 0, value: 45 })[0]

    expect(longer?.format).toMatchObject({ kind: 'timed', workSeconds: 45, restSeconds: 60 })
    expect(longer?.exercises[0]?.targets[0]?.value).toBeNull()
    expect(apply([longer ?? block], { blockIndex: 0, exerciseIndex: 0, value: 30 })).toEqual([
      block,
    ])
  })

  it('gives a station of a timed circuit its own work time, and back to the common one', () => {
    const block = createBlock(
      { kind: 'timed', rounds: 3, workSeconds: 30, restSeconds: 10, restBetweenRounds: null },
      {
        exercises: [hold('plank'), hold('wall-sit')].map((e) => ({
          ...e,
          targets: [createTarget({ metric: 'time', value: null })],
        })),
      },
    )
    const longer = apply([block], { blockIndex: 0, exerciseIndex: 1, value: 45 })[0]

    expect(longer?.exercises.map((exercise) => exercise.workSeconds)).toEqual([null, 45])
    expect(longer?.format).toEqual(block.format)
    expect(apply([longer ?? block], { blockIndex: 0, exerciseIndex: 1, value: 30 })).toEqual([
      block,
    ])
  })

  it('re-times a circuit round for a changed target, never for rounds', () => {
    const block = circuitBlock([reps('push-up', 10), reps('back-squat', 10)], 3, 0, 60)
    const longer = apply([block], { blockIndex: 0, exerciseIndex: 1, value: 40 })[0]
    const more = apply([block], { blockIndex: 0, sets: 6 })[0]
    if (block.format.kind !== 'every' || longer?.format.kind !== 'every') {
      throw new Error('every expected')
    }

    expect(longer.format.seconds).toBeGreaterThan(block.format.seconds)
    expect(apply([longer], { blockIndex: 0, exerciseIndex: 1, value: 10 })).toEqual([block])
    expect(more?.format).toEqual({ ...block.format, rounds: 6 })
  })

  it('removes an exercise, and the block when it was the only one', () => {
    const blocks = [untilDone([reps('push-up')]), untilDone([reps('back-squat'), reps('plank')])]
    const circuit = editBlocks(blocks, { blockIndex: 1, exerciseIndex: 0, remove: true })
    expect(circuit).toHaveLength(2)
    expect(circuit[1]).toMatchObject({ exercises: [{ ref: { catalogId: 'plank' } }] })
    expect(circuit[1]?.exercises).toHaveLength(1)

    const sets = editBlocks(blocks, { blockIndex: 0, exerciseIndex: 0, remove: true })
    expect(sets).toHaveLength(1)
    expect(sets[0]?.exercises).toHaveLength(2)
  })

  it('shrinks the round window of a circuit that loses an exercise', () => {
    const block = circuitBlock([reps('push-up', 30), reps('back-squat', 30)], 3, 0, 30)
    const next = editBlocks([block], { blockIndex: 0, exerciseIndex: 0, remove: true })[0]
    if (block.format.kind !== 'every' || next?.format.kind !== 'every') {
      throw new Error('every expected')
    }

    expect(next.format.seconds).toBeLessThan(block.format.seconds)
  })

  it('keeps the last exercise of the routine', () => {
    const only = [untilDone([reps('push-up')])]
    expect(editBlocks(only, { blockIndex: 0, exerciseIndex: 0, remove: true })).toBe(only)
  })

  it('reads indexes at the time each edit applies', () => {
    const blocks = [untilDone([reps('push-up')]), untilDone([reps('back-squat')], 3)]
    const next = apply(
      blocks,
      { blockIndex: 0, exerciseIndex: 0, remove: true },
      { blockIndex: 0, sets: 5 },
    )

    expect(next).toHaveLength(1)
    expect(rounds(next[0])).toBe(5)
  })
})
