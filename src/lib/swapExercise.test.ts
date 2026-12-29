import { describe, expect, it } from 'vitest'
import { circuitBlock, setsBlock } from '@/data/defaultRoutines/build'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Block } from './blockModel'
import { catalogExerciseRef } from './routines'
import { swapExercise } from './swapExercise'

const reps = (id: string, weightKg: number | null = null) =>
  createExercise({
    ref: catalogExerciseRef(id),
    targets: [createTarget({ metric: 'reps', value: 8, weightKg })],
  })

const hold = (id: string, value = 30) =>
  createExercise({
    ref: catalogExerciseRef(id),
    targets: [createTarget({ metric: 'time', value })],
  })

const untilDone = (exercises: ReturnType<typeof reps>[], rounds = 3): Block =>
  createBlock(
    { kind: 'untilDone', rounds, restBetweenExercises: 0, restBetweenRounds: 90 },
    { exercises },
  )

describe('swapExercise', () => {
  it('keeps the format, the rounds and the reps but not the weights of the old lift', () => {
    const lift = { ...reps('back-squat', 60), warmup: [{ value: 5, weightKg: 40 }] }
    const block = untilDone([lift], 4)
    const [next] = swapExercise([block], {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'front-squat',
    })

    expect(next).toMatchObject({
      id: block.id,
      format: block.format,
      exercises: [
        {
          ref: { source: 'catalog', catalogId: 'front-squat' },
          warmup: [{ value: 5, weightKg: null }],
          targets: [{ metric: 'reps', value: 8, weightKg: null }],
        },
      ],
    })
  })

  it('clears the note, and changes every target of a pyramid but not the sides it gives', () => {
    const block = untilDone([
      {
        ...reps('back-squat'),
        note: '3 s down',
        targets: [
          createTarget({ value: 10, weightKg: 40 }),
          createTarget({ value: 8, weightKg: 50, rpe: 8 }),
          createTarget({ value: { min: 5, max: null }, weightKg: 60 }),
        ],
      },
    ])
    const [next] = swapExercise([block], { blockIndex: 0, exerciseIndex: 0, exerciseId: 'plank' })

    expect(next?.exercises[0]).toMatchObject({ note: '' })
    expect(next?.exercises[0]?.targets).toEqual([
      expect.objectContaining({ metric: 'time', weightKg: null }),
      expect.objectContaining({ metric: 'time', weightKg: null, rpe: 8 }),
      expect.objectContaining({ metric: 'time', weightKg: null }),
    ])
    expect(new Set(next?.exercises[0]?.targets.map((target) => target.value)).size).toBe(1)
  })

  it('takes how the sides go from the new exercise', () => {
    const block = untilDone([reps('back-squat')])
    const next = swapExercise([block], {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'side-plank',
    })

    expect(next[0]?.exercises[0]?.sides).toBe('inTurn')
  })

  it('drops the warm-up sets when the new exercise does not take them', () => {
    const block = untilDone([{ ...reps('bench-press', 60), warmup: [{ value: 5, weightKg: 40 }] }])
    const swap = { blockIndex: 0, exerciseIndex: 0, exerciseId: 'push-up' }

    expect(swapExercise([block], swap)[0]?.exercises[0]?.warmup).toEqual([])
  })

  it('uses the new exercise’s own target when it is measured differently, and back', () => {
    const block = setsBlock(reps('back-squat'), 3, 90)
    const toHold = swapExercise([block], { blockIndex: 0, exerciseIndex: 0, exerciseId: 'plank' })
    const held = toHold[0]
    if (held?.format.kind !== 'every' || block.format.kind !== 'every') {
      throw new Error('every expected')
    }
    const [target] = held.exercises[0]?.targets ?? []
    expect(target?.metric).toBe('time')
    // The window keeps the rest and makes room for the new work.
    expect(held.format.seconds - Number(target?.value)).toBeGreaterThanOrEqual(90)
    expect(held.format.seconds % 15).toBe(0)

    const back = swapExercise(toHold, {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'back-squat',
    })[0]
    expect(back?.format).toMatchObject({ kind: 'every', rounds: 3, restBetweenRounds: 0 })
    expect(back?.exercises[0]?.targets[0]?.metric).toBe('reps')
  })

  it('re-times the round of a circuit and changes only that exercise', () => {
    const block = circuitBlock([reps('push-up'), reps('back-squat')], 3, 0, 60)
    const next = swapExercise([block], { blockIndex: 0, exerciseIndex: 1, exerciseId: 'plank' })[0]
    if (block.format.kind !== 'every' || next?.format.kind !== 'every') {
      throw new Error('every expected')
    }

    expect(next.exercises[0]).toEqual(block.exercises[0])
    expect(next.exercises[1]?.ref).toMatchObject({ catalogId: 'plank' })
    expect(next.format.rounds).toBe(3)
    expect(next.format.seconds).toBeGreaterThan(60)
  })

  it('keeps a hold on the clock without an amount', () => {
    const block = setsBlock(hold('plank', 40), 3, 60)
    const next = swapExercise([block], {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'dead-bug',
    })[0]
    const swapped = swapExercise([block], {
      blockIndex: 0,
      exerciseIndex: 0,
      exerciseId: 'wall-sit',
    })[0]

    expect(block.format).toMatchObject({ kind: 'timed', workSeconds: 40 })
    expect(next?.format).toEqual(block.format)
    expect(next?.exercises[0]?.targets[0]).toMatchObject({ metric: 'reps' })
    expect(swapped?.exercises[0]?.targets[0]).toMatchObject({ metric: 'time', value: null })
  })

  it('gives stations on the clock the time to change when the new one is a hold', () => {
    const block = createBlock(
      { kind: 'timed', rounds: 3, workSeconds: 30, restSeconds: 0, restBetweenRounds: null },
      { exercises: [reps('push-up'), reps('back-squat')] },
    )
    const next = swapExercise([block], { blockIndex: 0, exerciseIndex: 1, exerciseId: 'plank' })[0]

    expect(next?.format).toMatchObject({ kind: 'timed', restSeconds: 10 })
  })

  it('ignores a swap that points nowhere', () => {
    const blocks = [untilDone([reps('back-squat')])]
    expect(swapExercise(blocks, { blockIndex: 3, exerciseIndex: 0, exerciseId: 'plank' })).toBe(
      blocks,
    )
    expect(swapExercise(blocks, { blockIndex: 0, exerciseIndex: 4, exerciseId: 'plank' })).toBe(
      blocks,
    )
    expect(swapExercise(blocks, { blockIndex: 0, exerciseIndex: 0, exerciseId: 'nope' })).toBe(
      blocks,
    )
  })

  it('keeps an effort on the clock as long as the clock says, with no reps to count', () => {
    const effort = (id: string): Block =>
      createBlock(
        { kind: 'timed', rounds: 8, workSeconds: 20, restSeconds: 10, restBetweenRounds: null },
        {
          exercises: [
            createExercise({
              ref: catalogExerciseRef(id),
              targets: [createTarget({ metric: 'time', value: null })],
            }),
          ],
        },
      )
    const targetOf = (from: string, to: string) =>
      swapExercise([effort(from)], { blockIndex: 0, exerciseIndex: 0, exerciseId: to })[0]
        ?.exercises[0]?.targets[0]

    expect(targetOf('running', 'burpee')).toMatchObject({ metric: 'time', value: null })
    // A hold is held: what replaces it is counted.
    expect(targetOf('plank', 'push-up')).toMatchObject({ metric: 'reps' })
    expect(targetOf('plank', 'push-up')?.value).not.toBeNull()
  })
})
