// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import {
  advance,
  cancelWork,
  createRun,
  doLater,
  finishWork,
  pause,
  start,
  toggleEntry,
} from './runClock'
import { FRESH_EVENT_MS, countdownCue, cueForRunChange, secondsToChange } from './runCues'
import type { Run } from './runState'
import { customExerciseRef } from './routines'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

const ex = (
  id: string,
  options: { sides?: Sides; metric?: Target['metric']; value?: Target['value'] } = {},
): Exercise =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    sides: options.sides ?? 'together',
    targets: [
      createTarget({
        metric: options.metric ?? 'reps',
        value: options.value === undefined ? 10 : options.value,
      }),
    ],
  })

const blk = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })

const timed = (rounds: number, workSeconds: number, restSeconds: number): Format => ({
  kind: 'timed',
  rounds,
  workSeconds,
  restSeconds,
  restBetweenRounds: null,
})
const sets = (rounds: number, rest = 0): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: rest,
})

function begun(blocks: Block[], ready = 0): Run {
  return start(
    createRun(
      { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
      { readySeconds: ready },
    ),
    at(0),
  )
}

/** Runs a workout second by second and lists the cues with the second they sound at. */
function cuesOf(run: Run, seconds: number, attended = true): string[] {
  const heard: string[] = []
  let current = run
  for (let second = 0; second <= seconds; second += 1) {
    const { run: after, events } = advance(current, at(second), attended)
    const cue = cueForRunChange({ before: current, after, events, now: at(second), byUser: false })
    if (cue) {
      heard.push(`${second} ${cue}`)
    }
    current = after

    const counting = countdownCue(current, at(second))
    if (counting?.cue === 'soon') {
      heard.push(`${second} soon`)
    }
  }
  return heard
}

const holdTimed = (id: string, rounds: number) =>
  blk(id, timed(rounds, 40, 0), [ex(`${id}-ex`, { metric: 'time', value: null })])

describe('cueForRunChange', () => {
  it('says go when work begins after a countdown, and stop at the end', () => {
    const run = begun([blk('t', timed(1, 20, 0), [ex('a', { metric: 'time', value: null })])], 10)
    expect(cuesOf(run, 40)).toEqual(['10 start', '30 finish'])
  })

  it('makes one sound between rounds that follow each other', () => {
    expect(cuesOf(begun([holdTimed('s', 2)]), 90)).toEqual(['40 start', '80 finish'])
  })

  it('says stop when work gives way to a rest, and warns before work that follows a long one', () => {
    const run = begun([blk('t', timed(2, 40, 30), [ex('a', { metric: 'time', value: null })])])
    expect(cuesOf(run, 115)).toEqual(['40 done', '60 soon', '70 start', '110 finish'])
  })

  it('never says go for a block that waits for Start', () => {
    const two = holdTimed('t', 2)
    const next = { ...two, exercises: [...two.exercises, ...holdTimed('u', 1).exercises] }
    const run = begun([holdTimed('s', 1), next])
    expect(cuesOf(run, 60)).toEqual(['40 turn'])
  })

  it('says stop when the next block follows on its own', () => {
    const catalog = (id: string) =>
      createBlock(timed(1, 20, 0), {
        id,
        exercises: [
          createExercise({
            id: `${id}-ex`,
            ref: { source: 'catalog', catalogId: 'burpee', name: null },
            targets: [createTarget({ metric: 'time', value: null })],
          }),
        ],
      })
    const heard = cuesOf(begun([catalog('a'), catalog('b')]), 110)
    expect(heard[0]).toBe('20 done')
    expect(heard).toContain('80 start')
    expect(heard.at(-1)).toBe('100 finish')
  })

  it('tells the other side from the next exercise', () => {
    const run = begun(
      [blk('s', timed(1, 20, 0), [ex('hold', { sides: 'inTurn', metric: 'time', value: null })])],
      10,
    )
    // Ten seconds to get into position, twenty on each side with five to change.
    expect(cuesOf(run, 60)).toEqual(['10 start', '30 switch', '35 start', '55 finish'])
  })

  it('starts each window, warns before it and finishes the last', () => {
    const run = begun([
      blk('e', { kind: 'every', rounds: 2, seconds: 60, per: 'round', restBetweenRounds: 0 }, [
        ex('ea'),
      ]),
    ])
    expect(cuesOf(run, 130)).toEqual(['50 soon', '60 start', '120 finish'])
  })

  it('gives no done inside a window when the user says Done', () => {
    const run = begun([
      blk('e', { kind: 'every', rounds: 2, seconds: 60, per: 'round', restBetweenRounds: 0 }, [
        ex('ea'),
      ]),
    ])
    const after = finishWork(run, at(20))
    expect(
      cueForRunChange({ before: run, after, events: [], now: at(20), byUser: true }),
    ).toBeNull()
  })

  it('finishes a workout that ends in an AMRAP', () => {
    const run = begun([blk('m', { kind: 'amrap', seconds: 60 }, [ex('ma')])])
    expect(cuesOf(run, 70)).toEqual(['60 finish'])
  })

  it('says stop, not go, when an AMRAP runs out before sets without a clock', () => {
    const run = begun([
      blk('m', { kind: 'amrap', seconds: 60 }, [ex('ma')]),
      blk('s', sets(1), [ex('sa')]),
    ])
    expect(cuesOf(run, 70)).toEqual(['60 done'])
  })

  it('says go when a rest into plain sets of reps is over', () => {
    const run = finishWork(begun([blk('s', sets(2, 20), [ex('sa')])]), at(0))
    expect(cuesOf(run, 25)).toEqual(['10 soon', '20 start'])
  })

  it('announces the time cap with a stop and nothing more', () => {
    const run = begun([blk('f', { kind: 'forTime', rounds: 1, capSeconds: 30 }, [ex('fa')])])
    expect(cuesOf(run, 50)).toEqual(['30 done'])
  })

  it('stays silent about an event older than two seconds, as when catching up', () => {
    const run = begun([holdTimed('s', 2)])
    const late = 40 + FRESH_EVENT_MS / 1000
    const change = (second: number) => {
      const { run: after, events } = advance(run, at(second), true)
      return cueForRunChange({ before: run, after, events, now: at(second), byUser: false })
    }
    expect(change(late)).toBe('start')
    expect(change(late + 1)).toBeNull()
  })

  it('answers a set ticked by hand, but not while a rest begins or when it is taken back', () => {
    const state = (rest: number) => begun([blk('s', sets(2, rest), [ex('sa')])])
    const tick = (before: Run) => {
      const after = toggleEntry(before, at(5), 'sa', 0)
      return {
        after,
        cue: cueForRunChange({ before, after, events: [], now: at(5), byUser: true }),
      }
    }

    expect(tick(state(60)).cue).toBeNull()
    const first = tick(state(0))
    expect(first.cue).toBe('start')
    const back = toggleEntry(first.after, at(6), 'sa', 0)
    expect(
      cueForRunChange({ before: first.after, after: back, events: [], now: at(6), byUser: true }),
    ).toBeNull()
  })

  it('finishes when the user ends the last set, and turns at a setup', () => {
    const last = begun([blk('s', sets(1), [ex('sa')])])
    const done = finishWork(last, at(5))
    expect(
      cueForRunChange({ before: last, after: done, events: [], now: at(5), byUser: true }),
    ).toBe('finish')

    const two = begun([blk('s', sets(1), [ex('sa')]), holdTimed('t', 1)])
    const next = finishWork(two, at(5))
    expect(
      cueForRunChange({ before: two, after: next, events: [], now: at(5), byUser: true }),
    ).toBe('turn')
  })

  it('does not beep for a countdown the user starts, nor a block moved later', () => {
    const run = begun(
      [
        blk('s', sets(1), [ex('sa')]),
        blk('t', timed(1, 20, 0), [ex('ta', { metric: 'time', value: null })]),
      ],
      5,
    )
    const later = doLater(run, at(1))
    expect(
      cueForRunChange({ before: run, after: later, events: [], now: at(1), byUser: true }),
    ).toBeNull()
    const started = start(later, at(2))
    expect(
      cueForRunChange({ before: later, after: started, events: [], now: at(2), byUser: true }),
    ).toBeNull()
  })
})

describe('secondsToChange and countdownCue', () => {
  const hold = () => begun([blk('s', sets(1), [ex('sa', { metric: 'time', value: 20 })])])

  it('counts a hold, a rest and a window, and nothing while paused', () => {
    const held = hold()
    expect(secondsToChange(held, at(17))).toBe(3)
    expect(secondsToChange(pause(held, at(17)), at(100))).toBeNull()

    const rest = finishWork(begun([blk('s', sets(2, 30), [ex('sa')])]), at(0))
    expect(secondsToChange(rest, at(12))).toBe(18)

    const window = begun([
      blk('e', { kind: 'every', rounds: 2, seconds: 60, per: 'round', restBetweenRounds: 0 }, [
        ex('ea'),
      ]),
    ])
    expect(secondsToChange(window, at(58))).toBe(2)
    expect(secondsToChange(advance(window, at(61), true).run, at(61))).toBe(59)
  })

  it('counts the lead, and leaves work the user ends uncounted', () => {
    const lead = begun([blk('s', sets(1), [ex('sa', { metric: 'time', value: 20 })])], 10)
    expect(secondsToChange(lead, at(4))).toBe(6)
    expect(secondsToChange(begun([blk('s', sets(1), [ex('sa')])]), at(5))).toBeNull()
  })

  it('counts down an AMRAP and a time cap, and nothing past the cap', () => {
    const amrap = begun([blk('m', { kind: 'amrap', seconds: 60 }, [ex('ma')])])
    expect(secondsToChange(amrap, at(58))).toBe(2)
    const capped = begun([blk('f', { kind: 'forTime', rounds: 1, capSeconds: 60 }, [ex('fa')])])
    expect(secondsToChange(capped, at(57))).toBe(3)
    expect(secondsToChange(capped, at(61))).toBeNull()
  })

  it('counts nothing while waiting, and after a stop', () => {
    const stopped = cancelWork(hold(), at(5))
    expect(secondsToChange(stopped, at(6))).toBeNull()
  })

  it('ticks each of the last three seconds once, with the seconds left', () => {
    const held = hold()
    const heard = [10, 17, 17.5, 18, 19, 19.5, 20].flatMap((second) => {
      const cue = countdownCue(held, at(second))
      return cue ? [`${cue.cue} ${cue.seconds}`] : []
    })
    // The 17.5 s call is the same second as 17: the caller drops it by seconds left.
    expect(heard).toEqual(['tick 3', 'tick 3', 'tick 2', 'tick 1', 'tick 1'])
  })

  it('warns 10 s before work after a break of at least 20 s, not after a shorter one', () => {
    const long = finishWork(begun([blk('s', sets(2, 30), [ex('sa')])]), at(0))
    expect(countdownCue(long, at(20))).toEqual({ cue: 'soon', seconds: 10 })
    const short = finishWork(begun([blk('s', sets(2, 15), [ex('sa')])]), at(0))
    expect(countdownCue(short, at(5))).toBeNull()
  })

  it('does not warn in the last window before a stop', () => {
    const run = begun([
      blk('e', { kind: 'every', rounds: 2, seconds: 60, per: 'round', restBetweenRounds: 0 }, [
        ex('ea'),
      ]),
    ])
    expect(countdownCue(run, at(50))).toEqual({ cue: 'soon', seconds: 10 })
    expect(countdownCue(run, at(110))).toBeNull()
  })
})
