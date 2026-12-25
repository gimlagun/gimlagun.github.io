import { describe, expect, it } from 'vitest'
import { blockOnTheClock } from './blockClock'
import {
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
} from './blocks'
import { MAX_SETS } from './limits'
import { catalogExerciseRef, createExercise, type RoutineBlock } from './routines'
import { editBlocks, type BlockEdit } from './swapExercise'

const reps = (id: string, value = 8) =>
  createExercise({ ref: catalogExerciseRef(id), target: { metric: 'reps', value, weightKg: null } })

const hold = (id: string, value = 30) =>
  createExercise({ ref: catalogExerciseRef(id), target: { metric: 'time', value, weightKg: null } })

function apply(blocks: RoutineBlock[], ...edits: BlockEdit[]): RoutineBlock[] {
  return edits.reduce((current, edit) => editBlocks(current, edit), blocks)
}

describe('editBlocks', () => {
  it('changes the sets of a sets block and the rounds of the others', () => {
    const blocks = [
      createSetsBlock({ exercise: reps('push-up'), sets: 3 }),
      createCircuitBlock({ exercises: [reps('push-up')], rounds: 2 }),
      createEmomBlock({ exercises: [reps('push-up')], rounds: 5 }),
      createForTimeBlock({ exercises: [reps('push-up')], rounds: 4 }),
    ]
    const next = apply(
      blocks,
      { blockIndex: 0, sets: 5 },
      { blockIndex: 1, sets: 3 },
      { blockIndex: 2, sets: 6 },
      { blockIndex: 3, sets: 1 },
    )

    expect(
      next.map((block) =>
        block.kind === 'sets' ? block.sets : 'rounds' in block ? block.rounds : 0,
      ),
    ).toEqual([5, 3, 6, 1])
  })

  it('leaves blocks without sets or rounds alone', () => {
    const blocks = [createLadderBlock({ exercises: [reps('push-up')] }), createIntervalBlock()]
    expect(editBlocks(blocks, { blockIndex: 0, sets: 4 })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 1, sets: 4 })).toBe(blocks)
  })

  it('changes the target of one exercise', () => {
    const blocks = [createCircuitBlock({ exercises: [reps('push-up'), reps('back-squat')] })]
    const next = editBlocks(blocks, { blockIndex: 0, exerciseIndex: 1, value: 12 })[0]
    if (next?.kind !== 'circuit') throw new Error('circuit expected')

    expect(next.exercises.map((exercise) => exercise.target.value)).toEqual([8, 12])
  })

  it('does not change the reps of a ladder', () => {
    const blocks = [createLadderBlock({ exercises: [reps('push-up')] })]
    expect(editBlocks(blocks, { blockIndex: 0, exerciseIndex: 0, value: 12 })).toBe(blocks)
  })

  it('clamps amounts to 1 and the limits', () => {
    const blocks = [createSetsBlock({ exercise: reps('push-up'), sets: 3 })]
    const low = editBlocks(blocks, { blockIndex: 0, sets: 0 })[0]
    const high = editBlocks(blocks, { blockIndex: 0, sets: 5000 })[0]
    const zero = editBlocks(blocks, { blockIndex: 0, exerciseIndex: 0, value: -4 })[0]
    if (low?.kind !== 'sets' || high?.kind !== 'sets' || zero?.kind !== 'sets') {
      throw new Error('sets expected')
    }

    expect(low.sets).toBe(1)
    expect(high.sets).toBe(MAX_SETS)
    expect(zero.exercise.target.value).toBe(1)
  })

  it('ignores edits that point nowhere or change nothing', () => {
    const blocks = [createSetsBlock({ exercise: reps('push-up'), sets: 3 })]
    expect(editBlocks(blocks, { blockIndex: 4, sets: 2 })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, exerciseIndex: 2, value: 2 })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, exerciseIndex: 2, remove: true })).toBe(blocks)
    expect(editBlocks(blocks, { blockIndex: 0, sets: 3 })).toBe(blocks)
  })

  it('keeps the window of a timed set round when sets change, and back', () => {
    const block = blockOnTheClock(
      createSetsBlock({ exercise: reps('push-up'), sets: 3, restSeconds: 90 }),
    )
    const one = apply([block], { blockIndex: 0, sets: 1 })[0]
    if (block.kind !== 'sets' || one?.kind !== 'sets') throw new Error('sets expected')

    expect(one.setDurationSeconds).toBe(block.setDurationSeconds)
    expect(one.restSeconds).toBe(block.restSeconds)
    expect(apply([one], { blockIndex: 0, sets: 3 })).toEqual([block])
  })

  it('moves the window of timed sets with the work and returns to it', () => {
    const block = blockOnTheClock(
      createSetsBlock({ exercise: reps('push-up', 10), sets: 3, restSeconds: 60 }),
    )
    const more = apply([block], { blockIndex: 0, exerciseIndex: 0, value: 40 })[0]
    if (block.kind !== 'sets' || more?.kind !== 'sets') throw new Error('sets expected')

    expect(more.setDurationSeconds ?? 0).toBeGreaterThan(block.setDurationSeconds ?? 0)
    expect(more.restSeconds).toBe(0)
    expect(apply([more], { blockIndex: 0, exerciseIndex: 0, value: 10 })).toEqual([block])
  })

  it('times a hold by its work', () => {
    const block = blockOnTheClock(createSetsBlock({ exercise: hold('plank', 30), sets: 3 }))
    const longer = apply([block], { blockIndex: 0, exerciseIndex: 0, value: 45 })[0]
    if (longer?.kind !== 'sets') throw new Error('sets expected')

    expect(longer.setDurationSeconds).toBe(45)
    expect(apply([longer], { blockIndex: 0, exerciseIndex: 0, value: 30 })).toEqual([block])
  })

  it('re-times a circuit round for a changed target, never for rounds', () => {
    const block = blockOnTheClock(
      createCircuitBlock({
        exercises: [reps('push-up', 10), reps('back-squat', 10)],
        rounds: 3,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: 60,
      }),
    )
    const longer = apply([block], { blockIndex: 0, exerciseIndex: 1, value: 40 })[0]
    const rounds = apply([block], { blockIndex: 0, sets: 6 })[0]
    if (block.kind !== 'circuit' || longer?.kind !== 'circuit' || rounds?.kind !== 'circuit') {
      throw new Error('circuit expected')
    }

    expect(longer.roundDurationSeconds ?? 0).toBeGreaterThan(block.roundDurationSeconds ?? 0)
    expect(apply([longer], { blockIndex: 0, exerciseIndex: 1, value: 10 })).toEqual([block])
    expect(rounds.roundDurationSeconds).toBe(block.roundDurationSeconds)
    expect(rounds.rounds).toBe(6)
  })

  it('removes an exercise, and the block when it was the only one', () => {
    const blocks = [
      createSetsBlock({ exercise: reps('push-up') }),
      createCircuitBlock({ exercises: [reps('back-squat'), reps('plank')] }),
    ]
    const circuit = editBlocks(blocks, { blockIndex: 1, exerciseIndex: 0, remove: true })
    expect(circuit).toHaveLength(2)
    expect(circuit[1]).toMatchObject({
      kind: 'circuit',
      exercises: [{ ref: { catalogId: 'plank' } }],
    })

    const sets = editBlocks(blocks, { blockIndex: 0, exerciseIndex: 0, remove: true })
    expect(sets).toHaveLength(1)
    expect(sets[0]?.kind).toBe('circuit')
  })

  it('shrinks the round window of a circuit that loses an exercise', () => {
    const block = blockOnTheClock(
      createCircuitBlock({
        exercises: [reps('push-up', 30), reps('back-squat', 30)],
        restBetweenRoundsSeconds: 30,
      }),
    )
    const next = editBlocks([block], { blockIndex: 0, exerciseIndex: 0, remove: true })[0]
    if (block.kind !== 'circuit' || next?.kind !== 'circuit') throw new Error('circuit expected')

    expect(next.roundDurationSeconds ?? 0).toBeLessThan(block.roundDurationSeconds ?? 0)
  })

  it('keeps the last exercise of the routine, but counts an interval as content', () => {
    const only = [createSetsBlock({ exercise: reps('push-up') })]
    expect(editBlocks(only, { blockIndex: 0, exerciseIndex: 0, remove: true })).toBe(only)

    const withInterval = [createSetsBlock({ exercise: reps('push-up') }), createIntervalBlock()]
    expect(editBlocks(withInterval, { blockIndex: 0, exerciseIndex: 0, remove: true })).toEqual([
      withInterval[1],
    ])
  })

  it('reads indexes at the time each edit applies', () => {
    const blocks = [
      createSetsBlock({ exercise: reps('push-up') }),
      createSetsBlock({ exercise: reps('back-squat'), sets: 3 }),
    ]
    const next = apply(
      blocks,
      { blockIndex: 0, exerciseIndex: 0, remove: true },
      { blockIndex: 0, sets: 5 },
    )

    expect(next).toHaveLength(1)
    expect(next[0]).toMatchObject({ kind: 'sets', sets: 5 })
  })
})
