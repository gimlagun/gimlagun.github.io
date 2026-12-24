// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createCircuitBlock, createSetsBlock } from './blocks'
import { blockRoundPhases, phaseAt, phaseCall } from './roundPhases'
import { createExercise, type Metric } from './routines'

const exercise = (metric: Metric, value: number, perSide = false) =>
  createExercise({ perSide, target: { metric, value, weightKg: null } })

// 40 s of reps, 10 s to change, 30 s per side, 10 s to change, 30 s hold, then rest.
const circuit = createCircuitBlock({
  exercises: [exercise('reps', 10), exercise('time', 30, true), exercise('time', 30)],
  restBetweenExercisesSeconds: 10,
  roundDurationSeconds: 200,
})

describe('blockRoundPhases', () => {
  it('gives every exercise and timed side its time in the round', () => {
    const phases = blockRoundPhases(circuit) ?? []
    expect(phases.map(({ side, startsAt, endsAt }) => [side, startsAt, endsAt])).toEqual([
      [null, 0, 40],
      ['left', 50, 80],
      ['right', 80, 110],
      [null, 120, 150],
    ])
  })

  it('leaves supersets, untimed rounds and clocks that are too short to the user', () => {
    expect(blockRoundPhases({ ...circuit, restBetweenExercisesSeconds: 0 })).toBeNull()
    expect(blockRoundPhases({ ...circuit, roundDurationSeconds: null })).toBeNull()
    expect(blockRoundPhases({ ...circuit, roundDurationSeconds: 120 })).toBeNull()
  })

  it('switches sides in a timed hold, but not in a set of reps', () => {
    const hold = createSetsBlock({ exercise: exercise('time', 45, true), setDurationSeconds: 90 })
    expect(blockRoundPhases(hold)?.map((phase) => phase.side)).toEqual(['left', 'right'])

    const reps = createSetsBlock({ exercise: exercise('reps', 8, true), setDurationSeconds: 120 })
    expect(blockRoundPhases(reps)).toBeNull()
  })
})

describe('phaseAt', () => {
  const phases = blockRoundPhases(circuit) ?? []

  it('follows the round through work, changes and the final rest', () => {
    expect(phaseAt(phases, 0)).toEqual({ index: 0, working: true, changesAt: 40 })
    expect(phaseAt(phases, 45)).toEqual({ index: 0, working: false, changesAt: 50 })
    expect(phaseAt(phases, 80)).toEqual({ index: 2, working: true, changesAt: 110 })
    expect(phaseAt(phases, 160)).toEqual({ index: 3, working: false, changesAt: null })
  })
})

describe('phaseCall', () => {
  const phases = blockRoundPhases(circuit) ?? []

  it('calls the work with its time left and what follows', () => {
    const call = phaseCall(phases, 30)
    expect(call).toMatchObject({ kind: 'phase', working: true, secondsLeft: 10 })
    expect(call.kind === 'phase' && call.phase).toBe(phases[0])
    expect(call.kind === 'phase' && call.next).toBe(phases[1])
  })

  it('calls the next exercise, and the time to it, while changing over', () => {
    const call = phaseCall(phases, 45)
    expect(call).toMatchObject({ kind: 'phase', working: false, secondsLeft: 5 })
    expect(call.kind === 'phase' && call.phase).toBe(phases[1])
  })

  it('calls rest after the last one', () => {
    expect(phaseCall(phases, 160)).toEqual({ kind: 'rest' })
  })
})
