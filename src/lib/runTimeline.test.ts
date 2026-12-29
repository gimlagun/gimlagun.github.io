// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format, Target } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import {
  addRound,
  advance,
  cancelWork,
  createRun,
  doLater,
  endAmrap,
  finishWork,
  pause,
  resume,
  setLoad,
  start,
  toggleEntry,
} from './runClock'
import type { Run } from './runState'
import {
  currentSegment,
  elapsedSeconds,
  followingWork,
  leadRemaining,
  nextWork,
  remainingSeconds,
  runPhase,
  runTimes,
  segmentDone,
  sessionBlocks,
  sessionSeconds,
  timelineOf,
} from './runTimeline'
import { customExerciseRef } from './routines'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

const ex = (id: string, targets: Target[] = [createTarget()]): Exercise =>
  createExercise({ id, ref: customExerciseRef(id), targets })
const blk = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })
const sets = (rounds: number, rest = 60): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: rest,
})

const make = (blocks: Block[], ready = 10, loads: Run['loads'] = {}) =>
  createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: ready, loads },
  )

describe('sessionBlocks and timelineOf', () => {
  const blocks = () => [
    blk('a', sets(2), [ex('squat', [createTarget({ weightKg: 20 })])]),
    blk('b', sets(1), [ex('row')]),
  ]

  it('applies the loads target by target and follows the session order', () => {
    const run = make(blocks(), 10, { squat: [20, 40] })
    expect(sessionBlocks(run)[0]?.exercises[0]?.targets.map((target) => target.weightKg)).toEqual([
      20, 40,
    ])
    const later = doLater(start(run, at(0)), at(1))
    expect(sessionBlocks(later).map((block) => block.id)).toEqual(['b', 'a'])
    expect(timelineOf(later)[0]?.blockId).toBe('b')
  })

  it('is memoized on the routine, the order, the loads and the ready seconds', () => {
    const run = make(blocks())
    const timeline = timelineOf(run)
    expect(timelineOf(start(run, at(0)))).toBe(timeline)
    expect(timelineOf({ ...run, entries: {} })).toBe(timeline)
    expect(timelineOf(setLoad(run, 'squat', 0, 30))).not.toBe(timeline)
    expect(timelineOf({ ...run, readySeconds: 0 })).not.toBe(timeline)
    expect(timelineOf({ ...run, blockOrder: ['b', 'a'] })).not.toBe(timeline)
  })
})

describe('segmentDone and the next work', () => {
  it('is done when every log is, and for an AMRAP when it is over', () => {
    const run = start(
      make([
        blk('a', sets(2, 0), [ex('squat')]),
        blk('m', { kind: 'amrap', seconds: 30 }, [ex('burpee')], { readySeconds: 0 }),
      ]),
      at(0),
    )
    const [first, second, amrap] = timelineOf(run).filter((segment) => segment.role === 'work')
    if (!first || !second || !amrap) {
      throw new Error('segments')
    }

    expect(segmentDone(run, first)).toBe(false)
    const ticked = toggleEntry(run, at(2), 'squat', 0)
    expect(segmentDone(ticked, first)).toBe(true)
    expect(segmentDone(ticked, second)).toBe(false)
    expect(nextWork(ticked)?.id).toBe(second.id)
    expect(followingWork(ticked)?.id).toBe(amrap.id)
    expect(segmentDone(ticked, amrap)).toBe(false)
    expect(segmentDone(endAmrap(addRound(ticked, at(3), amrap.id), at(4), amrap.id), amrap)).toBe(
      true,
    )
    const rest = timelineOf(run).find((segment) => segment.role === 'setup')
    expect(rest && segmentDone(run, rest)).toBeFalsy()
  })

  it('names the work after the current one, not the one it is on', () => {
    const run = start(make([blk('a', sets(3, 0), [ex('squat')])]), at(0))
    expect(currentSegment(run)?.logs[0]?.index).toBe(0)
    expect(nextWork(run)?.logs[0]?.index).toBe(0)
    expect(followingWork(run)?.logs[0]?.index).toBe(1)
    const last = finishWork(finishWork(finishWork(run, at(1)), at(2)), at(3))
    expect(nextWork(last)).toBeNull()
    expect(followingWork(last)).toBeNull()
    expect(currentSegment(last)).toBeNull()
  })

  it('skips work ticked ahead of time', () => {
    const run = toggleEntry(
      start(make([blk('a', sets(3, 0), [ex('squat')])]), at(0)),
      at(1),
      'squat',
      0,
    )
    expect(nextWork(run)?.logs[0]?.index).toBe(1)
  })
})

describe('reading time', () => {
  const hold = () =>
    start(
      make([
        blk('h', sets(2, 30), [ex('plank', [createTarget({ metric: 'time', value: 40 })])], {
          readySeconds: 5,
        }),
      ]),
      at(0),
    )

  it('reads a countdown and then the work', () => {
    const run = hold()
    expect(runPhase(run, at(1))).toBe('ready')
    expect(remainingSeconds(run, at(2))).toBe(3)
    expect(elapsedSeconds(run, at(2))).toBe(2)
    const working = advance(run, at(5), true).run
    expect(runPhase(working, at(5))).toBe('work')
    expect(remainingSeconds(working, at(15))).toBe(30)
    expect(leadRemaining(working, at(15))).toBeNull()
    expect(sessionSeconds(working, at(15))).toBe(15)
  })

  it('freezes the segment and the session while paused', () => {
    const working = advance(hold(), at(5), true).run
    const paused = pause(working, at(15))
    expect(elapsedSeconds(paused, at(100))).toBe(10)
    expect(remainingSeconds(paused, at(100))).toBe(30)
    expect(sessionSeconds(paused, at(100))).toBe(15)
    expect(runPhase(paused, at(100))).toBe('work')
  })

  it('holds the clock of the segment at its seconds during a countdown', () => {
    const paused = pause(advance(hold(), at(5), true).run, at(15))
    const back = resume(paused, at(60))
    expect(runPhase(back, at(61))).toBe('ready')
    expect(leadRemaining(back, at(62))).toBe(3)
    expect(elapsedSeconds(back, at(62))).toBe(10)
    expect(remainingSeconds(back, at(62))).toBe(30)
  })

  it('reads the banked seconds while it waits', () => {
    const run = advance(hold(), at(5), true).run
    const stopped = cancelWork(advance(run, at(20), true).run, at(20))
    expect(runPhase(stopped, at(30))).toBe('waiting')
    expect(elapsedSeconds(stopped, at(30))).toBe(0)
  })

  it('has no remaining time for work the user ends, and counts the session from Start', () => {
    const run = make([blk('a', sets(1), [ex('squat')])])
    expect(sessionSeconds(run, at(50))).toBe(0)
    const started = start(run, at(10))
    expect(remainingSeconds(started, at(20))).toBeNull()
    expect(sessionSeconds(started, at(20))).toBe(10)
  })
})

describe('runPhase', () => {
  const blocks = () => [
    blk('a', sets(2, 30), [ex('squat')]),
    blk(
      'e',
      { kind: 'every', rounds: 1, seconds: 60, per: 'round', restBetweenRounds: 0 },
      [ex('row')],
      { readySeconds: 0 },
    ),
  ]

  it('says waiting before Start and at a setup, work, rest and done', () => {
    const run = make(blocks())
    expect(runPhase(run, at(0))).toBe('waiting')
    const working = start(run, at(0))
    expect(runPhase(working, at(1))).toBe('work')
    const resting = finishWork(working, at(5))
    expect(runPhase(resting, at(6))).toBe('rest')
    const second = finishWork(advance(resting, at(40), true).run, at(41))
    // The rest asked for after each set also comes before the next block.
    expect(runPhase(second, at(41))).toBe('rest')
    const setup = advance(second, at(110), true).run
    expect(runPhase(setup, at(110))).toBe('waiting')
    expect(currentSegment(setup)?.role).toBe('setup')
    const window = start(setup, at(120))
    expect(runPhase(window, at(120))).toBe('work')
    expect(runPhase(toggleEntry(window, at(130), 'row', 0), at(130))).toBe('rest')
    expect(runPhase(advance(window, at(270), true).run, at(270))).toBe('done')
  })
})

describe('runTimes', () => {
  it('has the seconds of each finished for-time work, one per repeat', () => {
    const run = start(
      make([
        blk('f', { kind: 'forTime', rounds: 1, capSeconds: null }, [ex('a')], {
          readySeconds: 0,
          repeat: { times: 2, restSeconds: 0 },
        }),
      ]),
      at(0),
    )
    expect(runTimes(run)).toEqual({})
    const once = finishWork(run, at(30))
    expect(runTimes(once)).toEqual({ f: [30] })
    expect(runTimes(finishWork(once, at(100)))).toEqual({ f: [30, 70] })
  })
})
