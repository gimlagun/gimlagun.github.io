// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { blockOnTheClock, stationChangeSeconds } from './blockClock'
import { createAmrapBlock, createCircuitBlock, createSetsBlock } from './blocks'
import { createExercise, type Exercise } from './routines'

function reps(value: number): Exercise {
  return createExercise({ target: { metric: 'reps', value, weightKg: null } })
}

function hold(seconds: number): Exercise {
  return createExercise({ target: { metric: 'time', value: seconds, weightKg: null } })
}

describe('blockOnTheClock', () => {
  it('folds the rest of repeated sets into a window rounded up to 15 s', () => {
    const block = blockOnTheClock(
      createSetsBlock({ exercise: reps(10), sets: 3, restSeconds: 60, setDurationSeconds: null }),
    )

    if (block.kind !== 'sets') throw new Error('expected a sets block')
    expect(block.setDurationSeconds).toBeGreaterThan(60)
    expect(block.setDurationSeconds! % 15).toBe(0)
    expect(block.restSeconds).toBe(0)
  })

  it('keeps the rest of a hold and times it by its work', () => {
    const block = blockOnTheClock(
      createSetsBlock({ exercise: hold(40), sets: 3, restSeconds: 30, setDurationSeconds: null }),
    )

    if (block.kind !== 'sets') throw new Error('expected a sets block')
    expect(block.setDurationSeconds).toBe(40)
    expect(block.restSeconds).toBe(30)
  })

  it('leaves a single set of reps untimed', () => {
    const block = createSetsBlock({ exercise: reps(10), sets: 1, setDurationSeconds: null })

    expect(blockOnTheClock(block)).toBe(block)
  })

  it('folds the rest between rounds of a circuit into the round window', () => {
    const block = blockOnTheClock(
      createCircuitBlock({
        exercises: [reps(10), reps(10)],
        rounds: 3,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: 60,
        roundDurationSeconds: null,
      }),
    )

    if (block.kind !== 'circuit') throw new Error('expected a circuit block')
    expect(block.roundDurationSeconds).toBeGreaterThan(60)
    expect(block.roundDurationSeconds! % 15).toBe(0)
    expect(block.restBetweenRoundsSeconds).toBe(0)
  })

  it('does not touch an explicit clock', () => {
    const sets = createSetsBlock({ exercise: reps(10), sets: 3, setDurationSeconds: 50 })
    const circuit = createCircuitBlock({
      exercises: [reps(10)],
      restBetweenRoundsSeconds: 30,
      roundDurationSeconds: 100,
    })

    expect(blockOnTheClock(sets)).toBe(sets)
    expect(blockOnTheClock(circuit)).toBe(circuit)
  })

  it('does not touch other kinds', () => {
    const amrap = createAmrapBlock({ exercises: [reps(5)], durationSeconds: 300 })

    expect(blockOnTheClock(amrap)).toBe(amrap)
  })
})

describe('stationChangeSeconds', () => {
  it('is 10 only for several exercises with a hold among them', () => {
    expect(stationChangeSeconds([reps(10), hold(30)])).toBe(10)
    expect(stationChangeSeconds([reps(10), reps(10)])).toBe(0)
    expect(stationChangeSeconds([hold(30)])).toBe(0)
  })
})
