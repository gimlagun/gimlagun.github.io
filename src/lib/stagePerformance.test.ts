// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Exercise, Format, Sides, Target } from './blockModel'
import { catalogExerciseRef } from './routines'
import { advance, createRun, finishWork, pause, resume, start } from './runClock'
import type { Run } from './runState'
import { workoutSteps } from './workout'
import { workoutStage } from './workoutStage'

const at = (seconds: number) => 1_000_000 + seconds * 1000

const ex = (
  id: string,
  metric: Target['metric'],
  value: Target['value'],
  sides: Sides = 'together',
): Exercise =>
  createExercise({
    id,
    ref: catalogExerciseRef(id),
    sides,
    targets: [createTarget({ metric, value })],
  })

const sets: Format = {
  kind: 'untilDone',
  rounds: 2,
  restBetweenExercises: 0,
  restBetweenRounds: 30,
}
const window: Format = {
  kind: 'every',
  rounds: 2,
  seconds: 45,
  per: 'round',
  restBetweenRounds: 0,
}

const make = (format: Format, ...exercises: Exercise[]): Run =>
  createRun(
    {
      id: 'r',
      name: 'R',
      description: '',
      libraryRoutineId: null,
      blocks: [createBlock(format, { id: 'b', exercises })],
      updatedAt: '',
    },
    { readySeconds: 10 },
  )

const on = (run: Run, seconds: number) => advance(run, at(seconds), true).run
const performed = (run: Run, seconds: number) =>
  workoutStage({
    run,
    steps: workoutSteps(run, 'en', (key) => key),
    language: 'en',
    now: at(seconds),
  }).performance

describe('what the figure does in a workout', () => {
  const hold = ex('deep-squat-hold', 'time', 20)

  it('loops until Start, counts down, holds and rests', () => {
    const waiting = make(sets, hold)
    expect(performed(waiting, 0)?.task.kind).toBe('loop')
    const run = start(waiting, at(0))
    expect(performed(on(run, 5), 5)).toMatchObject({
      task: { kind: 'ready', seconds: 10, after: null },
      startedAt: at(0),
    })
    expect(performed(on(run, 15), 15)).toMatchObject({
      task: { kind: 'work', metric: 'time', value: 20, ends: 'clock', inPosition: true },
      startedAt: at(10),
      frozenAt: null,
    })
    expect(performed(on(run, 31), 31)).toMatchObject({
      task: { kind: 'ready', seconds: 30, after: { side: null } },
      startedAt: at(30),
    })
  })

  it('stands still in a pause and in the countdown after it, and goes on from there', () => {
    const paused = pause(on(start(make(sets, hold), at(0)), 15), at(15))
    expect(performed(paused, 40)).toMatchObject({ startedAt: at(10), frozenAt: at(15) })
    const back = resume(paused, at(40))
    expect(performed(back, 45)).toMatchObject({
      task: { kind: 'work' },
      startedAt: 0,
      frozenAt: 5000,
    })
    expect(performed(on(back, 51), 51)).toMatchObject({ startedAt: at(45), frozenAt: null })
  })

  it('has the side of each set, and changes with the tap', () => {
    const run = start(make(sets, ex('single-arm-dumbbell-row', 'reps', 8, 'inTurn')), at(0))
    expect(performed(run, 1)?.task).toMatchObject({ side: 'left', ends: 'user', sides: 'one' })
    expect(performed(finishWork(run, at(20)), 21)).toMatchObject({
      task: { kind: 'work', side: 'right' },
      startedAt: at(20),
    })
  })

  it('begins again in each window, which may hold both sides', () => {
    const run = start(
      make(window, ex('single-arm-dumbbell-row', 'reps', { min: 8, max: 12 }, 'inTurn')),
      at(0),
    )
    const task = { kind: 'work', side: null, value: 8, sides: 'inTurn', ends: 'window' }
    expect(performed(on(run, 12), 12)).toMatchObject({ task, startedAt: at(10) })
    expect(performed(on(run, 60), 60)).toMatchObject({ task, startedAt: at(55) })
    // Done early: what is left of the window is rest.
    expect(performed(finishWork(on(run, 30), at(30)), 31)?.task.kind).toBe('ready')
  })

  it('only loops when the user sets the pace of a list', () => {
    const squat = ex('air-squat', 'reps', 8)
    expect(performed(start(make(sets, squat), at(0)), 5)?.task.kind).toBe('work')
    const amrap = on(start(make({ kind: 'amrap', seconds: 300 }, squat), at(0)), 15)
    expect(performed(amrap, 15)?.task.kind).toBe('loop')
    const many = on(start(make(window, squat, hold), at(0)), 15)
    expect(performed(many, 15)).toBeNull()
  })
})
