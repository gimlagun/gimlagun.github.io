// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import {
  advance,
  cancelWork,
  createRun,
  doLater,
  finishWork,
  laterMove,
  pause,
  resume,
  start,
  toggleEntry,
  undoDoLater,
} from './runClock'
import type { Run } from './runState'
import { currentSegment, elapsedSeconds, leadRemaining, runPhase } from './runTimeline'
import { customExerciseRef } from './routines'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000
const ex = (id: string, metric: 'reps' | 'time' | 'distance' = 'reps', value: number | null = 10) =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    targets: [createTarget({ metric, value, weightKg: null })],
  })
const blk = (id: string, format: Format, exercises: Exercise[]): Block =>
  createBlock(format, { id, exercises })
const make = (blocks: Block[], readySeconds = 10): Run =>
  createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds },
  )
const sets = (rounds: number): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: 60,
})
const every = (rounds: number): Format => ({
  kind: 'every',
  rounds,
  seconds: 60,
  per: 'round',
  restBetweenRounds: 0,
})
const timed = (rounds: number): Format => ({
  kind: 'timed',
  rounds,
  workSeconds: 30,
  restSeconds: 10,
  restBetweenRounds: null,
})
const tick = (run: Run, seconds: number, attended = true) => advance(run, at(seconds), attended).run

describe('ticks, pauses and moves at awkward moments', () => {
  it('keeps the planned time of an exercise when the round is ended with Done', () => {
    let run = make([blk('a', every(1), [ex('plank', 'time', 30), ex('x')])])
    run = finishWork(tick(start(run, T), 55), at(55))
    expect(run.entries.plank?.[0]).toMatchObject({ value: 30, confirmed: true })
  })

  it('goes on with the rest of a window when it is resumed after Done', () => {
    let run = make([blk('a', every(2), [ex('x')])])
    run = finishWork(tick(start(run, T), 30), at(30))
    run = resume(pause(run, at(40)), at(100))
    expect(leadRemaining(run, at(100))).toBeNull()
    expect(runPhase(run, at(100))).toBe('rest')
    expect(elapsedSeconds(run, at(100))).toBe(30)
  })

  it('takes the rest of a window back when its set is unticked', () => {
    let run = make([blk('a', every(2), [ex('x')])])
    run = finishWork(tick(start(run, T), 30), at(30))
    run = toggleEntry(run, at(31), 'x', 0)
    expect(runPhase(run, at(31))).toBe('work')
  })

  it('moves on when what it waits for is ticked by hand', () => {
    let run = make([blk('a', every(1), [ex('x')]), blk('b', sets(1), [ex('y')])])
    run = toggleEntry(run, T, 'x', 0)
    expect(currentSegment(run)?.blockId).toBe('b')
    run = toggleEntry(run, at(5), 'y', 0)
    expect(run.position).toBeNull()
  })

  it('ends when the last sets are ticked by hand during a rest', () => {
    let run = make([blk('a', sets(3), [ex('x')])])
    run = finishWork(start(run, T), at(20))
    expect(runPhase(run, at(20))).toBe('rest')
    run = toggleEntry(toggleEntry(run, at(21), 'x', 1), at(22), 'x', 2)
    expect(run.position).toBeNull()
  })

  it('offers Do later during the countdown, and keeps what a stopwatch had run', () => {
    let run = make([blk('a', sets(1), [ex('row', 'distance', 500)]), blk('b', sets(1), [ex('y')])])
    run = tick(start(run, T), 40)
    expect(laterMove(run, at(40))).toBeNull()
    run = resume(pause(run, at(40)), at(50))
    expect(laterMove(run, at(50))).not.toBeNull()
    run = doLater(run, at(50))
    expect(Object.values(run.banked)).toEqual([30])
  })

  it('leaves a stopwatch started since running when Do later is undone', () => {
    let run = make([blk('a', sets(1), [ex('x')]), blk('b', sets(1), [ex('row', 'distance', 500)])])
    run = start(run, T)
    const move = laterMove(run, T)
    run = tick(start(doLater(run, T), T), 60)
    const ran = elapsedSeconds(run, at(60))
    expect(ran).toBeGreaterThan(0)
    run = move ? undoDoLater(run, at(60), move) : run
    expect(currentSegment(run)?.blockId).toBe('b')
    expect(elapsedSeconds(run, at(60))).toBe(ran)
  })

  it('waits at a block on the clock that comes up with Do later, also without a countdown', () => {
    let run = make([blk('a', sets(1), [ex('x')]), blk('b', timed(1), [ex('y')])], 0)
    run = doLater(start(run, T), T)
    expect(runPhase(run, T)).toBe('waiting')
  })
  it('has work again when a set is unticked after the end, whichever it was', () => {
    let run = make([blk('a', sets(2), [ex('x')])])
    run = toggleEntry(toggleEntry(run, T, 'x', 0), at(5), 'x', 1)
    expect(run.position).toBeNull()
    run = toggleEntry(run, at(9), 'x', 0)
    expect(currentSegment(run)?.round).toBe(0)
    expect(toggleEntry(run, at(12), 'x', 0).position).toBeNull()
  })

  it('does not wait at a window whose work is done when its clock is stopped', () => {
    let run = make([blk('a', every(1), [ex('x')])])
    run = finishWork(tick(start(run, T), 30), at(30))
    expect(cancelWork(run, at(31)).position).toBeNull()
  })
})
