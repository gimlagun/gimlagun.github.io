// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { customExerciseRef } from './routines'
import { advance, createRun, finishWork, pause, start } from './runClock'
import type { Run } from './runState'
import { trainingStatus, trainingSteps } from './trainingStatus'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000
const t = (key: string, options?: Record<string, unknown>) =>
  options?.name ? `${key} ${String(options.name)}` : key

const ex = (id: string, metric: 'reps' | 'time' = 'reps', value: number | null = 10): Exercise =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    targets: [createTarget({ metric, value })],
  })

const blk = (id: string, format: Format, exercises: Exercise[]): Block =>
  createBlock(format, { id, exercises })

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

function make(blocks: Block[], ready = 0): Run {
  return createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: ready },
  )
}

const statusOf = (run: Run, seconds: number) => {
  const { steps } = trainingSteps(run, t, 'en')
  return trainingStatus(run, steps, at(seconds), t, 'en')
}

describe('trainingStatus', () => {
  it('names the set, with how many there are, while the user counts', () => {
    const run = make([blk('a', sets(3), [ex('squat')])])
    expect(statusOf(run, 0)).toMatchObject({
      main: 'squat · workout.set 1 / 3',
      detail: null,
      doneSets: 0,
      totalSets: 3,
      paused: false,
    })
  })

  it('asks for Start where a clock waits', () => {
    const run = make([blk('t', timed(2), [ex('a'), ex('b')])], 10)
    expect(statusOf(run, 0).main).toBe('workout.readyFor a · workout.round 1')
  })

  it('counts the countdown, the work with what is next, and the rest', () => {
    let run = start(make([blk('t', timed(2, 30, 10), [ex('a'), ex('b')])], 10), at(0))
    expect(statusOf(run, 4)).toMatchObject({
      main: 'workout.getReady 0:06',
      detail: 'a · workout.round 1',
    })

    run = advance(run, at(15), true).run
    expect(statusOf(run, 15)).toMatchObject({
      main: '0:25 · a · workout.round 1',
      detail: 'workout.next: b · workout.round 1',
    })

    run = advance(run, at(42), true).run
    expect(statusOf(run, 42)).toMatchObject({
      main: 'workout.rest 0:08',
      detail: 'workout.next: b · workout.round 1',
    })
  })

  it('says rest and what comes next after Done, and paused', () => {
    let run = start(make([blk('a', sets(2, 45), [ex('squat')])]), at(0))
    run = finishWork(run, at(5))
    expect(statusOf(run, 15)).toMatchObject({
      main: 'workout.rest 0:35',
      detail: 'workout.next: squat · workout.set 2',
      doneSets: 1,
    })
    expect(statusOf(pause(run, at(15)), 20)).toMatchObject({
      main: 'workout.paused',
      paused: true,
    })
  })

  it('reads an AMRAP, a list for time and a hold by what is left or has run', () => {
    const amrap = start(make([blk('m', { kind: 'amrap', seconds: 300 }, [ex('a')])]), at(0))
    expect(statusOf(amrap, 100).main).toBe('workout.amrap 3:20')

    const list = start(
      make([blk('f', { kind: 'forTime', rounds: 1, capSeconds: null }, [ex('a')])]),
      at(0),
    )
    expect(statusOf(list, 75).main).toBe('workout.forTime 1:15')

    const hold = start(make([blk('h', sets(1), [ex('plank', 'time', 40)])], 0), at(0))
    expect(statusOf(hold, 10).main).toBe('0:30 · plank · workout.set 1')
  })

  it('has nothing left to say at the end', () => {
    let run = start(make([blk('a', sets(1), [ex('squat')])]), at(0))
    run = finishWork(run, at(5))
    expect(statusOf(run, 6)).toMatchObject({ main: 'workout.allDone', doneSets: 1 })
  })
})
