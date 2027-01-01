// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import {
  addRound,
  adjustRest,
  advance,
  cancelWork,
  createRun,
  doLater,
  doNow,
  editEntry,
  endAmrap,
  finishWork,
  keepLoggedAway,
  laterMove,
  nowMove,
  pause,
  rateEntry,
  removeRound,
  restartWork,
  resume,
  setLoad,
  skip,
  snapshotWork,
  start,
  toggleEntry,
  undoDoLater,
  undoFinish,
  undoLoggedAway,
  runTimes,
} from './runClock'
import type { Run, RunEvent } from './runState'
import {
  currentSegment,
  elapsedSeconds,
  followingWork,
  leadRemaining,
  nextWork,
  remainingSeconds,
  runPhase,
  sessionBlocks,
  sessionSeconds,
} from './runTimeline'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { customExerciseRef } from './routines'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

const ex = (
  id: string,
  options: {
    sides?: Sides
    metric?: Target['metric']
    value?: Target['value']
    targets?: Target[]
    weightKg?: number | null
  } = {},
): Exercise =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    sides: options.sides ?? 'together',
    targets: options.targets ?? [
      createTarget({
        metric: options.metric ?? 'reps',
        value: options.value === undefined ? 10 : options.value,
        weightKg: options.weightKg ?? null,
      }),
    ],
  })

const blk = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })

const sets = (rounds: number, restBetweenRounds = 60, restBetweenExercises = 0): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises,
  restBetweenRounds,
})
const timed = (rounds: number, workSeconds = 30, restSeconds = 10): Format => ({
  kind: 'timed',
  rounds,
  workSeconds,
  restSeconds,
  restBetweenRounds: null,
})
const every = (rounds: number, seconds = 60, per: 'round' | 'exercise' = 'round'): Format => ({
  kind: 'every',
  rounds,
  seconds,
  per,
  restBetweenRounds: 0,
})
const amrap = (seconds: number): Format => ({ kind: 'amrap', seconds })
const forTime = (capSeconds: number | null = null, rounds = 1): Format => ({
  kind: 'forTime',
  rounds,
  capSeconds,
})

function make(blocks: Block[], ready = 10): Run {
  return createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: ready },
  )
}

/** The run with Start pressed at second 0. */
const begun = (blocks: Block[], ready = 10) => start(make(blocks, ready), at(0))

const run = (state: Run, seconds: number, attended = true) =>
  advance(state, at(seconds), attended).run

const where = (state: Run): string => {
  const segment = currentSegment(state)
  if (!segment) {
    return 'end'
  }

  const waiting = runPhase(state, 0) === 'waiting' ? ' waiting' : ''
  return `${segment.role} ${segment.exerciseIds.join('+')}${segment.side ? ` ${segment.side}` : ''}${waiting}`
}

const doneCount = (state: Run, id: string) =>
  (state.entries[id] ?? []).filter((entry) => entry.done).length

const events = (state: Run, from: number, to: number, attended = true): RunEvent[] => {
  const all: RunEvent[] = []
  let current = state
  for (let second = from; second <= to; second += 1) {
    const result = advance(current, at(second), attended)
    current = result.run
    all.push(...result.events)
  }
  return all
}

describe('createRun', () => {
  it('makes one entry per set, as planned, and waits at the first segment', () => {
    const state = make([
      blk('a', sets(2), [
        ex('squat', { targets: [createTarget({ value: { min: 8, max: 12 }, weightKg: 40 })] }),
        ex('plank', { metric: 'time', value: null }),
        ex('lunge', { sides: 'inTurn' }),
      ]),
    ])
    expect(state.entries.squat).toHaveLength(2)
    expect(state.entries.squat?.[0]).toMatchObject({
      value: 8,
      weightKg: 40,
      done: false,
      confirmed: false,
    })
    expect(state.entries.plank?.[0]?.value).toBeNull()
    expect(state.entries.lunge?.map((entry) => entry.side)).toEqual([
      'left',
      'right',
      'left',
      'right',
    ])
    expect(state.startedAt).toBeNull()
    expect(runPhase(state, at(0))).toBe('waiting')
    expect(currentSegment(state)?.role).toBe('work')
  })

  it('has no entries for an AMRAP and no position without blocks', () => {
    const state = make([blk('m', amrap(60), [ex('burpee')])])
    expect(state.entries.burpee).toEqual([])
    expect(make([]).position).toBeNull()
    expect(runPhase(make([]), 0)).toBe('done')
  })

  it('applies the loads target by target', () => {
    const state = createRun(
      {
        id: 'r',
        name: 'R',
        description: '',
        libraryRoutineId: null,
        updatedAt: '',
        blocks: [blk('a', sets(3), [ex('squat')])],
      },
      { readySeconds: 10, loads: { squat: [20, 30, 30] } },
    )
    expect(state.entries.squat?.map((entry) => entry.weightKg)).toEqual([20, 30, 30])
    expect(sessionBlocks(state)[0]?.exercises[0]?.targets.map((target) => target.weightKg)).toEqual(
      [20, 30, 30],
    )
  })
})

describe('Start', () => {
  it('starts the session clock and begins work with no clock at once', () => {
    const state = begun([blk('a', sets(2), [ex('squat')])])
    expect(state.startedAt).toBe(at(0))
    expect(runPhase(state, at(0))).toBe('work')
    expect(state.position?.seconds).toBeNull()
    expect(state.position?.startedAt).toBe(at(0))
  })

  it('goes from a setup through the ready to the work, which begins unattended too', () => {
    const state = begun([blk('t', timed(1, 20), [ex('hold', { metric: 'time', value: null })])])
    expect(where(state)).toBe('ready hold')
    expect(runPhase(state, at(0))).toBe('ready')
    expect(where(run(state, 9.9, false))).toBe('ready hold')
    const working = run(state, 10, false)
    expect(where(working)).toBe('work hold')
    expect(remainingSeconds(working, at(15))).toBe(15)
  })

  it('uses the ready seconds of the block over the routine, and 0 is at once', () => {
    const format = timed(1, 20)
    const own = begun([blk('t', format, [ex('a', { metric: 'time' })], { readySeconds: 3 })], 10)
    expect(run(own, 3).position?.seconds).toBe(20)
    expect(where(run(own, 3))).toBe('work a')
    expect(where(begun([blk('t', format, [ex('a', { metric: 'time' })])], 0))).toBe('work a')
  })

  it('does not restart what already runs', () => {
    const state = begun([blk('a', sets(2), [ex('squat')])])
    expect(start(state, at(5))).toEqual(state)
  })
})

describe('rest', () => {
  it('starts the next timed round of the block when it ends', () => {
    const state = begun([blk('t', timed(3, 30, 10), [ex('a', { metric: 'time', value: null })])], 0)
    expect(where(run(state, 29))).toBe('work a')
    expect(where(run(state, 30))).toBe('rest ')
    expect(where(run(state, 40))).toBe('work a')
    expect(doneCount(run(state, 40), 'a')).toBe(1)
  })

  it('goes on to work the user ends after a rest of rep sets', () => {
    const state = begun([blk('a', sets(2, 60), [ex('squat')])])
    const resting = finishWork(state, at(10))
    expect(where(resting)).toBe('rest ')
    expect(resting.position?.seconds).toBe(60)
    const next = run(resting, 70)
    expect(where(next)).toBe('work squat')
    expect(next.position?.seconds).toBeNull()
    expect(next.position?.startedAt).toBe(at(70))
  })

  it('does not rest after the last set of the workout', () => {
    let state = begun([blk('a', sets(2, 60), [ex('squat')])])
    state = run(finishWork(state, at(5)), 65)
    state = finishWork(state, at(70))
    expect(state.position).toBeNull()
    expect(runPhase(state, at(70))).toBe('done')
  })

  it('goes to the other side of a per-side set at once', () => {
    const state = begun(
      [blk('a', sets(1), [ex('lunge', { sides: 'inTurn', metric: 'time', value: 30 })])],
      10,
    )
    expect(where(state)).toBe('ready lunge left')
    const left = run(state, 10)
    expect(where(left)).toBe('work lunge left')
    const side = finishWork(left, at(20))
    expect(where(side)).toBe('ready lunge right')
    expect(where(skip(side, at(21)))).toBe('work lunge right')
  })
})

describe('get ready', () => {
  const clock = (id: string, ref = 'burpee') =>
    blk(
      id,
      { kind: 'timed', rounds: 1, workSeconds: 20, restSeconds: 0, restBetweenRounds: null },
      [
        createExercise({
          id: `${id}-ex`,
          ref: { source: 'catalog', catalogId: ref, name: null },
          targets: [createTarget({ metric: 'time', value: null })],
        }),
      ],
    )

  it('starts the next block between blocks when attended', () => {
    const state = begun([clock('a'), clock('b')], 0)
    const over = run(state, 20)
    expect(where(over)).toBe('ready b-ex')
    expect(currentSegment(over)?.betweenBlocks).toBe(true)
    expect(where(run(over, 80))).toBe('work b-ex')
  })

  it('waits for Start between blocks when nobody is looking', () => {
    const state = begun([clock('a'), clock('b')])
    const over = run(state, 90, false)
    expect(where(over)).toBe('work b-ex waiting')
    expect(over.position?.startedAt).toBeNull()
    expect(runPhase(over, at(90))).toBe('waiting')
    // That countdown is long over: Start gives time to get into position again.
    const started = start(over, at(100))
    expect(runPhase(started, at(100))).toBe('ready')
    expect(leadRemaining(started, at(100))).toBe(10)
  })

  it('waits at the setup of a block that needs one, and at the ready between blocks when it opens', () => {
    const reps = blk('r', sets(1, 0), [ex('squat')])
    const state = begun([
      reps,
      blk('t', timed(1, 20), [ex('hold', { metric: 'time', value: null })]),
    ])
    const over = finishWork(state, at(5))
    expect(where(over)).toBe('setup hold waiting')
    expect(where(start(over, at(30)))).toBe('ready hold')
  })

  it('follows the session order, which the user can change', () => {
    const state = begun([blk('a', sets(1, 0), [ex('a1')]), blk('b', sets(1, 0), [ex('b1')])])
    const later = doLater(state, at(1))
    expect(where(later)).toBe('work b1')
    expect(where(finishWork(later, at(2)))).toBe('work a1')
  })

  it('goes back to a set left undone further up', () => {
    let state = begun([blk('a', sets(3, 0), [ex('squat')])])
    state = toggleEntry(state, at(1), 'squat', 1)
    state = toggleEntry(state, at(2), 'squat', 2)
    expect(where(state)).toBe('work squat')
    // Done on the first set: the next not done is the first one the user skipped over: none left.
    state = finishWork(state, at(3))
    expect(state.position).toBeNull()
  })

  it('skips the sets ticked by hand ahead of time', () => {
    let state = begun([blk('a', sets(3, 0), [ex('squat')])])
    state = toggleEntry(state, at(1), 'squat', 1)
    state = finishWork(state, at(2))
    expect(doneCount(state, 'squat')).toBe(2)
    expect(currentSegment(state)?.logs[0]?.index).toBe(2)
  })
})

describe('hold', () => {
  const holdBlock = () =>
    blk('h', sets(2, 30), [ex('plank', { metric: 'time', value: 20 })], { readySeconds: 0 })

  it('logs the seconds it ran when it ends, then rests', () => {
    const state = begun([holdBlock()])
    expect(where(state)).toBe('work plank')
    const over = run(state, 20)
    expect(where(over)).toBe('rest ')
    expect(over.entries.plank?.[0]).toMatchObject({
      done: true,
      value: 20,
      durationSeconds: 20,
      confirmed: true,
      completedAt: at(20),
    })
  })

  it('keeps the seconds held when the user ends it early', () => {
    const state = begun([holdBlock()])
    const over = finishWork(state, at(12))
    expect(over.entries.plank?.[0]).toMatchObject({
      value: 12,
      durationSeconds: 12,
      confirmed: true,
    })
    expect(where(over)).toBe('rest ')
  })

  it('is logged away when nobody was looking', () => {
    const over = run(begun([holdBlock()]), 25, false)
    expect(over.entries.plank?.[0]?.confirmed).toBe(false)
    expect(over.loggedAway).toEqual({ blockId: 'h', sets: [{ exerciseId: 'plank', index: 0 }] })
  })

  it('is stopped by ticking it by hand, which then rests', () => {
    const state = begun([holdBlock()])
    const over = toggleEntry(state, at(5), 'plank', 0)
    expect(where(over)).toBe('rest ')
    expect(over.entries.plank?.[0]).toMatchObject({ done: true, confirmed: true })
  })
})

describe('timed', () => {
  it('logs every exercise of a round, rests and goes on to the block after the last', () => {
    const state = begun(
      [
        blk('t', timed(2, 30, 10), [
          ex('a', { metric: 'time', value: null }),
          ex('b', { metric: 'time', value: null }),
        ]),
        blk('s', sets(1), [ex('squat')]),
      ],
      0,
    )
    expect(run(state, 30).entries.a?.[0]).toMatchObject({ done: true, value: 30, confirmed: true })
    expect(where(run(state, 40))).toBe('work b')
    const ended = run(state, 150)
    expect(doneCount(ended, 'a')).toBe(2)
    expect(doneCount(ended, 'b')).toBe(2)
    expect(where(ended)).toBe('work squat')
  })

  it('starts the next round at once when there is no rest', () => {
    const state = begun([blk('t', timed(2, 30, 0), [ex('a', { metric: 'time', value: null })])], 0)
    expect(where(run(state, 30))).toBe('work a')
    expect(doneCount(run(state, 30), 'a')).toBe(1)
  })

  it('logs both sides of a per-side set, with a change between them', () => {
    const state = begun(
      [blk('t', timed(1, 20, 10), [ex('lunge', { sides: 'inTurn', metric: 'time', value: null })])],
      0,
    )
    expect(where(run(state, 20))).toBe('ready lunge right')
    expect(where(run(state, 25))).toBe('work lunge right')
    const ended = run(state, 45)
    expect(ended.entries.lunge?.map((entry) => entry.done)).toEqual([true, true])
  })

  it('logs reps as planned, unconfirmed, and keeps the planned value', () => {
    const state = begun([blk('t', timed(1, 30, 0), [ex('squat', { value: 12 })])], 0)
    const ended = run(state, 30)
    expect(ended.entries.squat?.[0]).toMatchObject({ value: 12, confirmed: false, done: true })
    expect(
      run(begun([blk('t', timed(1, 30, 0), [ex('squat', { value: null })])], 0), 30).entries
        .squat?.[0]?.value,
    ).toBeNull()
  })

  it('only logs what was not ticked by hand during the round', () => {
    const state = begun([blk('t', timed(1, 30, 0), [ex('a'), ex('b')])], 0)
    const ticked = toggleEntry(state, at(10), 'a', 0)
    const ended = run(ticked, 60)
    expect(ended.entries.a?.[0]).toMatchObject({ completedAt: at(10), confirmed: true })
    expect(ended.entries.b?.[0]).toMatchObject({ completedAt: at(60), confirmed: false })
  })

  it('goes on timing timed reps after Done, with the rest of the time as rest', () => {
    const state = begun([blk('t', timed(2, 30, 0), [ex('squat')])], 0)
    const done = finishWork(state, at(10))
    expect(done.entries.squat?.[0]).toMatchObject({ confirmed: true, completedAt: at(10) })
    expect(runPhase(done, at(10))).toBe('rest')
    expect(where(run(done, 30))).toBe('work squat')
    expect(run(done, 30).entries.squat?.[0]?.completedAt).toBe(at(10))
  })

  it('ends timed work for time early, with the seconds it ran as value', () => {
    const state = begun([blk('t', timed(2, 30, 10), [ex('a', { metric: 'time', value: null })])], 0)
    const done = finishWork(state, at(12))
    expect(done.entries.a?.[0]).toMatchObject({ value: 12, confirmed: true })
    expect(where(done)).toBe('rest ')
  })
})

describe('the last work on a clock', () => {
  it('ends the workout with Done, with no rest to wait for', () => {
    for (const format of [every(2, 60), timed(2, 60, 0)]) {
      const state = begun([blk('e', format, [ex('a')], { readySeconds: 0 })])
      const first = finishWork(state, at(20))
      expect(runPhase(first, at(20))).toBe('rest')
      const last = finishWork(run(first, 61), at(80))
      expect(last.position).toBeNull()
      // Ticked by hand in the list it is the same.
      expect(toggleEntry(run(first, 61), at(80), 'a', 1).position).toBeNull()
      // Taking the tick back opens the set again.
      expect(where(toggleEntry(last, at(85), 'a', 1))).toContain('waiting')
    }
  })

  it('rests for what is left of the window when another block follows', () => {
    const blocks = [
      blk('e', every(1, 60), [ex('a')], { readySeconds: 0 }),
      blk('f', every(1, 60), [ex('b')], { readySeconds: 0 }),
    ]
    expect(runPhase(finishWork(begun(blocks), at(20)), at(20))).toBe('rest')
  })
})

describe('every', () => {
  const window = () => blk('e', every(3, 60), [ex('a')], { readySeconds: 0 })

  it('logs each window when it is due and ends after the last', () => {
    const state = begun([window()])
    expect(events(state, 0, 130).filter((item) => item.type === 'segment-over')).toHaveLength(2)
    const ended = run(state, 180)
    expect(ended.position).toBeNull()
    expect(doneCount(ended, 'a')).toBe(3)
    expect(ended.entries.a?.[0]).toMatchObject({ completedAt: at(60), confirmed: false })
  })

  it('shows rest after Done and logs a ticked window once, as the user said', () => {
    const state = begun([window()])
    const done = toggleEntry(state, at(20), 'a', 0)
    expect(runPhase(done, at(20))).toBe('rest')
    expect(done.position?.workDone).toBe(true)
    const next = run(done, 60)
    expect(where(next)).toBe('work a')
    expect(next.position?.workDone).toBe(false)
    expect(next.entries.a?.[0]).toMatchObject({ completedAt: at(20), confirmed: true })
  })

  it('finishes a window with Done and keeps the clock', () => {
    const done = finishWork(begun([window()]), at(25))
    expect(done.entries.a?.[0]?.confirmed).toBe(true)
    expect(done.position?.startedAt).toBe(at(0))
  })

  it('goes on to the next block when attended', () => {
    const state = begun([window(), blk('s', sets(1), [ex('squat')])])
    expect(where(run(state, 180))).toBe('work squat')
  })
})

describe('AMRAP', () => {
  const block = () => blk('m', amrap(60), [ex('burpee')], { readySeconds: 0 })

  it('is marked as over at its end, and rounds can still be set', () => {
    let state = begun([block(), blk('s', sets(1), [ex('squat')])])
    state = addRound(state, at(10), currentSegment(state)?.id ?? '')
    state = addRound(state, at(20), currentSegment(state)?.id ?? '')
    const id = currentSegment(state)?.id ?? ''
    const over = run(state, 60)
    expect(over.amrapsOver).toEqual([id])
    expect(over.amrapRounds[id]).toBe(2)
    expect(where(over)).toBe('work squat')
    expect(removeRound(addRound(over, at(70), id), id).amrapRounds[id]).toBe(2)
    expect(removeRound(removeRound(removeRound(over, id), id), id).amrapRounds[id]).toBe(0)
  })

  it('can be ended early', () => {
    const state = begun([block(), blk('s', sets(1), [ex('squat')])])
    const id = currentSegment(state)?.id ?? ''
    const over = endAmrap(state, at(20), id)
    expect(where(over)).toBe('work squat')
    expect(over.amrapRounds[id]).toBe(0)
    expect(endAmrap(over, at(21), id)).toBe(over)
  })

  it('ends the workout when it is the last block', () => {
    expect(run(begun([block()]), 60).position).toBeNull()
  })
})

describe('for time', () => {
  const block = (cap: number | null = null) =>
    blk('f', forTime(cap, 2), [ex('a'), ex('b')], { readySeconds: 0 })

  it('announces the cap once and leaves the work running', () => {
    const state = begun([block(60)])
    const all = events(state, 0, 120)
    expect(all.filter((item) => item.type === 'cap')).toHaveLength(1)
    expect(all.find((item) => item.type === 'cap')?.at).toBe(at(60))
    expect(where(run(state, 120))).toBe('work a+b')
  })

  it('does not announce it again after the clock was stopped and started', () => {
    let state = run(begun([block(60)]), 70)
    state = cancelWork(state, at(70))
    expect(state.banked[currentSegment(state)?.id ?? '']).toBe(70)
    state = start(state, at(80))
    expect(where(state)).toBe('work a+b')
    expect(state.position?.capCued).toBe(true)
    expect(elapsedSeconds(state, at(80))).toBe(70)
    state = run(state, 100)
    expect(events(state, 100, 130).filter((item) => item.type === 'cap')).toHaveLength(0)
  })

  it('finishes the whole list, banks the time and can be taken back', () => {
    const state = run(begun([block()]), 90)
    const snapshot = snapshotWork(state, at(90))
    const done = finishWork(state, at(90))
    expect(done.position).toBeNull()
    expect(
      Object.values(done.entries)
        .flat()
        .every((entry) => entry.done && entry.confirmed),
    ).toBe(true)
    expect(runTimes(done)).toEqual({ f: [90] })
    if (!snapshot) {
      throw new Error('no snapshot')
    }
    const back = undoFinish(done, at(95), snapshot)
    expect(doneCount(back, 'a')).toBe(0)
    expect(runTimes(back)).toEqual({})
    expect(elapsedSeconds(back, at(95))).toBe(90)
    expect(runPhase(back, at(95))).toBe('work')
  })

  it('stops with the time it had when the last entry is ticked', () => {
    let state = begun([block()])
    for (const [id, index, second] of [
      ['a', 0, 10],
      ['b', 0, 20],
      ['a', 1, 30],
    ] as const) {
      state = toggleEntry(state, at(second), id, index)
      expect(state.position).not.toBeNull()
    }
    state = toggleEntry(state, at(40), 'b', 1)
    expect(state.position).toBeNull()
    expect(runTimes(state)).toEqual({ f: [40] })
  })

  it('excludes the pauses from the time', () => {
    let state = begun([block()])
    state = pause(state, at(20))
    state = resume(state, at(50))
    state = advance(state, at(80), true).run
    expect(elapsedSeconds(state, at(80))).toBe(50)
    expect(runTimes(finishWork(state, at(80)))).toEqual({ f: [50] })
  })

  it('gives the later time after Finish, Undo and Finish again', () => {
    const state = run(begun([block()]), 30)
    const snapshot = snapshotWork(state, at(30))
    if (!snapshot) {
      throw new Error('no snapshot')
    }
    const done = finishWork(state, at(30))
    const back = undoFinish(done, at(40), snapshot)
    expect(runTimes(finishWork(back, at(70)))).toEqual({ f: [60] })
  })

  it('bank one time per repeat', () => {
    let state = begun([
      blk('f', forTime(null, 1), [ex('a')], {
        repeat: { times: 2, restSeconds: 30 },
        readySeconds: 0,
      }),
    ])
    state = finishWork(state, at(20))
    expect(where(state)).toBe('rest ')
    state = finishWork(run(state, 50), at(80))
    expect(runTimes(state)).toEqual({ f: [20, 30] })
  })
})

describe('distance and open stopwatch', () => {
  const swim = () =>
    blk('d', sets(2, 30), [ex('swim', { metric: 'distance', value: 400 })], { readySeconds: 0 })

  it('stops the stopwatch on Done, logs its seconds and starts again after the rest', () => {
    const state = begun([swim()])
    const done = finishWork(state, at(95))
    expect(done.entries.swim?.[0]).toMatchObject({
      durationSeconds: 95,
      value: 400,
      confirmed: true,
    })
    expect(where(done)).toBe('rest ')
    expect(where(run(done, 125))).toBe('work swim')
  })

  it('logs without a time when the stopwatch was never started', () => {
    const state = cancelWork(begun([swim()]), at(0))
    const done = finishWork(state, at(10))
    expect(done.entries.swim?.[0]).toMatchObject({ durationSeconds: null, confirmed: true })
  })

  it('writes the seconds of an open hold as its value', () => {
    const state = begun([
      blk('h', sets(1), [ex('plank', { metric: 'time', value: null })], { readySeconds: 0 }),
    ])
    const done = finishWork(state, at(33))
    expect(done.entries.plank?.[0]).toMatchObject({ value: 33, durationSeconds: 33 })
    const back = toggleEntry(done, at(34), 'plank', 0)
    expect(back.entries.plank?.[0]).toMatchObject({
      done: false,
      value: null,
      durationSeconds: null,
    })
  })

  it('restores the target of a timed hold when it is unticked, and keeps an edit', () => {
    const state = begun([
      blk('h', sets(1), [ex('plank', { metric: 'time', value: 40 })], { readySeconds: 0 }),
    ])
    const done = finishWork(state, at(25))
    expect(done.entries.plank?.[0]?.value).toBe(25)
    expect(toggleEntry(done, at(26), 'plank', 0).entries.plank?.[0]?.value).toBe(40)
    const edited = editEntry(done, 'plank', 0, { value: 30 })
    expect(toggleEntry(edited, at(26), 'plank', 0).entries.plank?.[0]?.value).toBe(30)
  })
})

describe('ticking by hand', () => {
  it('moves on when the work the user ends is ticked, with a rest', () => {
    const state = begun([blk('a', sets(2, 60), [ex('squat')])])
    const ticked = toggleEntry(state, at(5), 'squat', 0)
    expect(where(ticked)).toBe('rest ')
    expect(ticked.entries.squat?.[0]).toMatchObject({ confirmed: true, completedAt: at(5) })
  })

  it('never stops a running clock when another set is ticked', () => {
    const state = begun([blk('t', timed(2, 30, 10), [ex('a', { metric: 'time', value: null })])], 0)
    const ticked = toggleEntry(state, at(5), 'a', 1)
    expect(ticked.position).toEqual(state.position)
    // Nothing is left once the first round is logged, so there is no rest after it.
    expect(run(ticked, 30).position).toBeNull()
    expect(run(ticked, 30).entries.a?.[1]?.completedAt).toBe(at(5))
  })

  it('takes back a tick, cancelling the rest it started and going back to the set', () => {
    const state = begun([blk('a', sets(2, 60), [ex('squat')])])
    const ticked = toggleEntry(state, at(5), 'squat', 0)
    const back = toggleEntry(ticked, at(8), 'squat', 0)
    expect(where(back)).toBe('work squat')
    expect(back.entries.squat?.[0]).toMatchObject({ done: false, confirmed: false })
  })

  it('goes back to a hold waiting for Start', () => {
    const state = begun([
      blk('h', sets(2, 60), [ex('plank', { metric: 'time', value: 20 })], { readySeconds: 0 }),
    ])
    const over = run(state, 20)
    const back = toggleEntry(over, at(22), 'plank', 0)
    expect(where(back)).toBe('work plank waiting')
    const resumed = start(back, at(30))
    expect(resumed.position?.lead).toBeNull()
    expect(where(resumed)).toBe('work plank')
  })

  it('moves nothing while paused', () => {
    const state = pause(begun([blk('a', sets(2, 60), [ex('squat')])]), at(3))
    const ticked = toggleEntry(state, at(5), 'squat', 0)
    expect(ticked.entries.squat?.[0]?.done).toBe(true)
    expect(ticked.position).toEqual(state.position)
    expect(ticked.pausedAt).toBe(at(3))
  })

  it('starts the session clock when the first set is ticked', () => {
    const state = toggleEntry(make([blk('a', sets(2), [ex('squat')])]), at(5), 'squat', 0)
    expect(state.startedAt).toBe(at(5))
  })

  it('edits and rates a set that is done, which confirms it; the same rating clears it', () => {
    let state = toggleEntry(make([blk('a', sets(1), [ex('squat')])]), at(1), 'squat', 0)
    state = { ...state, entries: { squat: [{ ...state.entries.squat![0]!, confirmed: false }] } }
    state = editEntry(state, 'squat', 0, { value: 12, weightKg: 50 })
    expect(state.entries.squat?.[0]).toMatchObject({ value: 12, weightKg: 50, confirmed: true })
    state = rateEntry(state, 'squat', 0, 8)
    expect(state.entries.squat?.[0]?.rpe).toBe(8)
    expect(rateEntry(state, 'squat', 0, 8).entries.squat?.[0]?.rpe).toBeNull()
  })

  it('does not count a set edited or rated before it is done as confirmed', () => {
    let state = make([blk('a', every(1, 30), [ex('squat')])])
    state = editEntry(state, 'squat', 0, { value: 12 })
    state = rateEntry(state, 'squat', 0, 8)
    expect(state.entries.squat?.[0]).toMatchObject({
      value: 12,
      rpe: 8,
      done: false,
      confirmed: false,
    })
    state = run(start(state, at(0)), 60)
    expect(state.entries.squat?.[0]).toMatchObject({
      value: 12,
      rpe: 8,
      done: true,
      confirmed: false,
    })
  })
})

describe('loads', () => {
  const state = () => make([blk('a', sets(4), [ex('squat', { weightKg: 20 })])])

  it('changes the round and the later ones that had the same weight, and the sets not done', () => {
    let current = toggleEntry(state(), at(1), 'squat', 0)
    current = setLoad(current, 'squat', 1, 30)
    expect(current.entries.squat?.map((entry) => entry.weightKg)).toEqual([20, 30, 30, 30])
    expect(
      sessionBlocks(current)[0]?.exercises[0]?.targets.map((target) => target.weightKg),
    ).toEqual([20, 30, 30, 30])
  })

  it('leaves later rounds with another weight alone and keeps done sets', () => {
    let current = setLoad(state(), 'squat', 2, 25)
    current = toggleEntry(current, at(1), 'squat', 2)
    current = setLoad(current, 'squat', 1, 22)
    expect(current.entries.squat?.map((entry) => entry.weightKg)).toEqual([20, 22, 25, 25])
    expect(setLoad(current, 'squat', 3, null).entries.squat?.[3]?.weightKg).toBeNull()
  })
})

describe('catching up', () => {
  const blocks = () => [
    blk('t', timed(3, 20, 10), [ex('a', { metric: 'time', value: null }), ex('b')]),
    blk('e', every(2, 30), [ex('c')]),
    blk('m', amrap(30), [ex('d')]),
  ]

  it('gives the same result in one call as in many small ticks', () => {
    const state = begun(blocks())
    const one = advance(state, at(400), true)
    let many = state
    const manyEvents: RunEvent[] = []
    for (let second = 0; second <= 400; second += 1) {
      const result = advance(many, at(second), true)
      many = result.run
      manyEvents.push(...result.events)
    }
    expect(one.run).toEqual(many)
    expect(one.events).toEqual(manyEvents)
  })

  it('stamps each transition with the time it was due', () => {
    const state = begun([blk('t', timed(2, 30, 10), [ex('a', { metric: 'time', value: null })])], 0)
    const result = advance(state, at(500), true)
    expect(result.events.map((event) => [event.type, (event.at - T) / 1000])).toEqual([
      ['segment-over', 30],
      ['segment-over', 40],
      ['segment-over', 70],
    ])
    expect(result.run.entries.a?.map((entry) => entry.completedAt)).toEqual([at(30), at(70)])
  })

  it('lets unattended work finish while the next block waits', () => {
    const state = begun(
      [
        blk('a', timed(1, 20, 0), [ex('x', { metric: 'time', value: null })]),
        // Two exercises the catalog does not know: what they need is the user's to set up.
        blk('b', timed(1, 20, 0), [ex('y', { metric: 'time', value: null }), ex('z')]),
      ],
      0,
    )
    expect(where(run(state, 500, false))).toBe('setup y waiting')
  })

  it('terminates, is idempotent and returns the same object when nothing is due', () => {
    const state = begun(blocks())
    const first = advance(state, at(10_000), false)
    expect(where(first.run)).toBe('setup c waiting')
    const second = advance(first.run, at(10_000), false)
    expect(second.run).toBe(first.run)
    expect(second.events).toEqual([])
    expect(advance(state, at(1), true).run).toBe(state)
  })

  it('catches up unattended first, then attended', () => {
    const state = begun(
      [
        blk('a', timed(1, 20, 0), [ex('x', { metric: 'time', value: null })]),
        // Two exercises the catalog does not know: what they need is the user's to set up.
        blk('b', timed(1, 20, 0), [ex('y', { metric: 'time', value: null }), ex('z')]),
      ],
      0,
    )
    const away = run(state, 21, false)
    expect(away.loggedAway?.sets).toHaveLength(1)
    const back = run(away, 25, true)
    expect(where(back)).toBe('setup y waiting')
  })

  it('does nothing while paused or before Start', () => {
    const state = make(blocks())
    expect(advance(state, at(1000), true).run).toBe(state)
    const paused = pause(begun(blocks()), at(5))
    expect(advance(paused, at(1000), true).run).toBe(paused)
  })
})

describe('pause', () => {
  it('freezes a rest and gives back the same time left', () => {
    let state = finishWork(begun([blk('a', sets(2, 60), [ex('squat')])]), at(10))
    state = pause(state, at(30))
    expect(remainingSeconds(state, at(500))).toBe(40)
    state = resume(state, at(500))
    expect(remainingSeconds(state, at(500))).toBe(40)
    expect(where(run(state, 540))).toBe('work squat')
  })

  it('freezes a ready the same way', () => {
    let state = begun([blk('t', timed(1, 20), [ex('a', { metric: 'time', value: null })])])
    state = resume(pause(state, at(4)), at(100))
    expect(remainingSeconds(state, at(100))).toBe(6)
    expect(where(run(state, 106))).toBe('work a')
  })

  it('gives a countdown into work on a clock when resuming, with the time it had', () => {
    let state = begun([
      blk('h', sets(1), [ex('plank', { metric: 'time', value: 60 })], { readySeconds: 5 }),
    ])
    state = run(state, 5)
    state = pause(run(state, 25), at(25))
    expect(elapsedSeconds(state, at(300))).toBe(20)
    state = resume(state, at(300))
    expect(runPhase(state, at(300))).toBe('ready')
    expect(leadRemaining(state, at(302))).toBe(3)
    expect(elapsedSeconds(state, at(302))).toBe(20)
    expect(remainingSeconds(state, at(302))).toBe(40)
    const back = run(state, 305.0 + 0)
    expect(runPhase(back, at(305))).toBe('work')
    expect(elapsedSeconds(back, at(305))).toBe(20)
    expect(where(run(back, 345))).toBe('end')
  })

  it('resumes work on a clock at once when the ready seconds are 0', () => {
    let state = begun([
      blk('h', sets(1), [ex('plank', { metric: 'time', value: 60 })], { readySeconds: 0 }),
    ])
    state = resume(pause(state, at(10)), at(20))
    expect(runPhase(state, at(20))).toBe('work')
    expect(elapsedSeconds(state, at(25))).toBe(15)
  })

  it('goes on with a pause that interrupted the countdown', () => {
    let state = begun([
      blk('h', sets(1), [ex('plank', { metric: 'time', value: 60 })], { readySeconds: 5 }),
    ])
    state = run(state, 5)
    state = pause(run(state, 20), at(20))
    state = resume(state, at(100))
    expect(leadRemaining(state, at(102))).toBe(3)
    state = pause(state, at(102))
    state = resume(state, at(200))
    expect(leadRemaining(state, at(201))).toBe(2)
    expect(elapsedSeconds(state, at(201))).toBe(15)
  })

  it('ignores a second pause, a resume that is not paused and a pause before Start', () => {
    const state = begun([blk('a', sets(1), [ex('squat')])])
    const paused = pause(state, at(5))
    expect(pause(paused, at(9))).toBe(paused)
    expect(resume(state, at(9))).toBe(state)
    const fresh = make([blk('a', sets(1), [ex('squat')])])
    expect(pause(fresh, at(1))).toBe(fresh)
  })

  it('counts several pauses out of the session time', () => {
    let state = begun([blk('a', sets(1), [ex('squat')])])
    state = resume(pause(state, at(10)), at(20))
    state = resume(pause(state, at(30)), at(60))
    expect(sessionSeconds(state, at(70))).toBe(30)
    expect(sessionSeconds(pause(state, at(80)), at(500))).toBe(40)
  })

  it('resumes when the user presses Start', () => {
    let state = begun([blk('a', sets(2, 60), [ex('squat')])])
    state = pause(finishWork(state, at(10)), at(20))
    state = start(state, at(50))
    expect(state.pausedAt).toBeNull()
    expect(remainingSeconds(state, at(50))).toBe(50)
  })

  it('finishes work while paused at the moment of the pause', () => {
    let state = pause(begun([blk('a', sets(2, 60), [ex('squat')])]), at(10))
    state = finishWork(state, at(40))
    expect(state.entries.squat?.[0]?.completedAt).toBe(at(10))
    state = resume(state, at(100))
    expect(remainingSeconds(state, at(100))).toBe(60)
  })
})

describe('rest and countdown changes', () => {
  const resting = () => finishWork(begun([blk('a', sets(2, 60), [ex('squat')])]), at(10))

  it('moves the end by the delta', () => {
    expect(remainingSeconds(adjustRest(resting(), at(10), 15), at(10))).toBe(75)
    expect(remainingSeconds(adjustRest(resting(), at(10), -20), at(10))).toBe(40)
  })

  it('ends the rest now when it goes past it, as a skip does', () => {
    const state = adjustRest(resting(), at(30), -100)
    expect(where(run(state, 30))).toBe('work squat')
    expect(run(state, 30).position?.startedAt).toBe(at(30))
  })

  it('does nothing without a rest or a ready', () => {
    const state = begun([blk('a', sets(2, 60), [ex('squat')])])
    expect(adjustRest(state, at(5), 10)).toBe(state)
    expect(skip(state, at(5))).toBe(state)
  })

  it('skips a rest into work with no clock at once', () => {
    const state = skip(resting(), at(20))
    expect(where(state)).toBe('work squat')
    expect(state.position?.lead).toBeNull()
  })

  it('skips a rest into work on a clock with a countdown of the ready seconds or what is left', () => {
    const base = begun([
      blk('h', sets(2, 60), [ex('plank', { metric: 'time', value: 20 })], { readySeconds: 5 }),
    ])
    const resting = run(run(base, 5), 25)
    expect(where(resting)).toBe('rest ')
    const early = skip(resting, at(30))
    expect(where(early)).toBe('work plank')
    expect(early.position?.lead?.seconds).toBe(5)
    expect(runPhase(early, at(30))).toBe('ready')
    const late = skip(resting, at(82))
    expect(late.position?.lead?.seconds).toBe(3)
    expect(where(run(late, 85))).toBe('work plank')
    expect(runPhase(run(late, 85), at(85))).toBe('work')
  })

  it('moves a countdown, and skips it', () => {
    const base = finishWork(
      run(
        begun([
          blk('h', sets(2, 60), [ex('plank', { metric: 'time', value: 20 })], { readySeconds: 5 }),
        ]),
        5,
      ),
      at(7),
    )
    const lead = skip(base, at(10))
    expect(leadRemaining(adjustRest(lead, at(12), 4), at(12))).toBe(7)
    const now = skip(lead, at(13))
    expect(now.position?.lead).toBeNull()
    expect(runPhase(now, at(13))).toBe('work')
  })

  it('skips a ready at once', () => {
    const state = begun([blk('t', timed(1, 20), [ex('a', { metric: 'time', value: null })])])
    const skipped = skip(state, at(3))
    expect(runPhase(skipped, at(3))).toBe('work')
    expect(skipped.position?.startedAt).toBe(at(3))
  })
})

describe('stopping and restarting work', () => {
  const hold = () =>
    begun([blk('h', sets(1), [ex('plank', { metric: 'time', value: 60 })], { readySeconds: 5 })])

  it('stops a hold and waits at it, forgetting its time', () => {
    const state = cancelWork(run(run(hold(), 5), 30), at(30))
    expect(where(state)).toBe('work plank waiting')
    expect(state.banked).toEqual({})
    const again = start(state, at(40))
    expect(again.position?.lead?.elapsed).toBe(0)
  })

  it('banks the seconds of a stopwatch and goes on from them', () => {
    const state = begun([blk('f', forTime(), [ex('a')], { readySeconds: 5 })])
    const stopped = cancelWork(run(state, 45), at(45))
    expect(stopped.banked[currentSegment(stopped)?.id ?? '']).toBe(40)
    const again = start(stopped, at(100))
    expect(leadRemaining(again, at(100))).toBe(5)
    expect(elapsedSeconds(again, at(102))).toBe(40)
    const running = run(again, 105)
    expect(elapsedSeconds(running, at(115))).toBe(50)
    expect(running.banked).toEqual({})
  })

  it('restarts from zero with a countdown', () => {
    const state = restartWork(run(run(hold(), 5), 30), at(30))
    expect(runPhase(state, at(30))).toBe('ready')
    expect(elapsedSeconds(state, at(32))).toBe(0)
    expect(elapsedSeconds(run(state, 40), at(40))).toBe(5)
  })

  it('does nothing outside work on a clock', () => {
    const state = begun([blk('a', sets(1), [ex('squat')])])
    expect(cancelWork(state, at(3))).toBe(state)
  })
})

describe('sets logged away', () => {
  const away = () =>
    run(
      begun(
        [
          blk('t', timed(2, 20, 0), [ex('a', { metric: 'time', value: null })]),
          blk('s', sets(1), [ex('squat')]),
        ],
        0,
      ),
      40,
      false,
    )

  it('collects what the clock logged unattended and takes it back, waiting at the first', () => {
    const state = away()
    expect(state.loggedAway?.sets).toEqual([
      { exerciseId: 'a', index: 0 },
      { exerciseId: 'a', index: 1 },
    ])
    const back = undoLoggedAway(state)
    expect(doneCount(back, 'a')).toBe(0)
    expect(back.entries.a?.[0]).toMatchObject({ value: null, confirmed: false, completedAt: null })
    expect(back.loggedAway).toBeNull()
    expect(where(back)).toBe('work a waiting')
    expect(currentSegment(back)?.logs[0]?.index).toBe(0)
  })

  it('keeps what was logged once the user has seen it', () => {
    const state = keepLoggedAway(away())
    expect(state.loggedAway).toBeNull()
    expect(doneCount(state, 'a')).toBe(2)
    expect(keepLoggedAway(state)).toBe(state)
    expect(undoLoggedAway(state)).toBe(state)
  })

  it('collects nothing while attended', () => {
    const state = run(
      begun([blk('t', timed(1, 20, 0), [ex('a', { metric: 'time', value: null })])], 0),
      40,
    )
    expect(state.loggedAway).toBeNull()
  })

  it('is cleared by the next logged set or Start', () => {
    expect(toggleEntry(away(), at(50), 'squat', 0).loggedAway).toBeNull()
    expect(start(away(), at(50)).loggedAway).toBeNull()
  })
})

describe('time reading', () => {
  it('measures the session without the pauses and the segment while it runs', () => {
    let state = begun([blk('a', sets(2, 60), [ex('squat')])])
    state = finishWork(state, at(10))
    expect(elapsedSeconds(state, at(25))).toBe(15)
    expect(remainingSeconds(state, at(25))).toBe(45)
    expect(sessionSeconds(state, at(25))).toBe(25)
    expect(sessionSeconds(make([blk('a', sets(1), [ex('squat')])]), at(5))).toBe(0)
    expect(remainingSeconds(begun([blk('a', sets(1), [ex('squat')])]), at(5))).toBeNull()
  })

  it('tells the work that is next and the one after', () => {
    const state = begun([blk('a', sets(2, 60), [ex('squat'), ex('row')])])
    expect(nextWork(state)?.exerciseIds).toEqual(['squat'])
    expect(followingWork(state)?.exerciseIds).toEqual(['row'])
  })
})

describe('doing a block later', () => {
  const three = () =>
    begun([
      blk('a', sets(2, 60), [ex('a1')]),
      blk('b', sets(1), [ex('b1')]),
      blk('c', sets(1), [ex('c1')]),
    ])

  it('moves the current block to the end and cancels the rest that led to it', () => {
    const resting = finishWork(three(), at(5))
    const later = doLater(resting, at(10))
    expect(later.blockOrder).toEqual(['b', 'c', 'a'])
    expect(where(later)).toBe('work b1')
    expect(doneCount(later, 'a1')).toBe(1)
  })

  it('is not offered when no other block is unfinished', () => {
    const state = begun([blk('a', sets(1), [ex('a1')])])
    expect(laterMove(state, at(1))).toBeNull()
    expect(doLater(state, at(1))).toBe(state)
  })

  it('is not offered while a hold or a clock runs', () => {
    const hold = begun([
      blk('a', sets(1), [ex('a1', { metric: 'time', value: 30 })], { readySeconds: 0 }),
      blk('b', sets(1), [ex('b1')]),
    ])
    expect(where(hold)).toBe('work a1')
    expect(laterMove(hold, at(5))).toBeNull()
    expect(laterMove(cancelWork(hold, at(5)), at(5))).toEqual({ blockId: 'a', index: 0 })
  })

  it('cycles through the remaining blocks without getting stuck', () => {
    let state = three()
    for (let round = 0; round < 7; round += 1) {
      state = doLater(state, at(1 + round))
    }
    expect(state.blockOrder).toHaveLength(3)
    expect(nextWork(state)).not.toBeNull()
  })

  it('leaves a block with some sets done to be finished later', () => {
    const state = toggleEntry(three(), at(2), 'a1', 0)
    const later = doLater(finishWork(state, at(3)), at(4))
    expect(nextWork(later)?.blockId).toBe('b')
    expect(doneCount(later, 'a1')).toBe(1)
  })

  it('waits for the user when the block that comes up is on a clock', () => {
    const state = begun([
      blk('a', sets(1), [ex('a1')]),
      blk('t', timed(1, 20), [ex('t1', { metric: 'time', value: null })]),
    ])
    expect(where(doLater(state, at(3)))).toBe('setup t1 waiting')
  })

  it('keeps what a stopped stopwatch ran', () => {
    const state = begun([
      blk('f', forTime(), [ex('f1')], { readySeconds: 0 }),
      blk('b', sets(1), [ex('b1')]),
    ])
    const stopped = cancelWork(run(state, 30), at(30))
    const moved = doNow(stopped, at(31), 'b')
    expect(moved.blockOrder).toEqual(['b', 'f'])
    expect(moved.banked[currentSegment(stopped)?.id ?? '']).toBe(30)
  })

  it('brings a picked block to the front, stopping what runs, and can be taken back', () => {
    const state = begun([
      blk('f', forTime(), [ex('f1')], { readySeconds: 0 }),
      blk('b', sets(1), [ex('b1')]),
    ])
    const move = nowMove(state, at(30), 'b')
    expect(move).toEqual({ blockId: 'b', index: 1 })
    const now = doNow(run(state, 30), at(30), 'b')
    expect(where(now)).toBe('work b1')
    expect(now.banked['f:0:0:*:-:work']).toBe(30)
    const back = undoDoLater(now, at(40), move ?? { blockId: 'b', index: 1 })
    expect(back.blockOrder).toEqual(['f', 'b'])
    expect(where(back)).toBe('setup f1 waiting')
  })

  it('does nothing for the current block, a finished one or an unknown one', () => {
    const state = three()
    expect(nowMove(state, at(1), 'a')).toBeNull()
    expect(nowMove(state, at(1), 'zz')).toBeNull()
    expect(doNow(state, at(1), 'a')).toBe(state)
    const done = toggleEntry(toggleEntry(state, at(2), 'a1', 0), at(3), 'a1', 1)
    expect(nowMove(done, at(4), 'a')).toBeNull()
  })

  it('works while paused, and the pause goes on', () => {
    const state = pause(three(), at(5))
    const later = doLater(state, at(50))
    expect(later.pausedAt).toBe(at(5))
    expect(where(later)).toBe('work b1')
  })

  it('makes the session blocks follow the new order', () => {
    expect(sessionBlocks(doLater(three(), at(1))).map((block) => block.id)).toEqual(['b', 'c', 'a'])
  })
})

describe('the library', () => {
  type Action = { second: number; kind: 'start' | 'done' }

  /** Plays a run to its end, jumping in time, and tells what the user did and when. */
  function play(initial: Run) {
    let state = initial
    let second = 0
    const script: Action[] = []
    const completions = new Map<string, number>()
    const seen = (before: Run, after: Run) => {
      for (const [id, list] of Object.entries(after.entries)) {
        list.forEach((entry, index) => {
          const was = before.entries[id]?.[index]?.done ?? false
          if (entry.done && !was) {
            completions.set(`${id}:${index}`, (completions.get(`${id}:${index}`) ?? 0) + 1)
          }
          if (!entry.done && was) {
            completions.set(`${id}:${index}`, -1000)
          }
        })
      }
    }

    for (let step = 0; step < 20_000 && state.position; step += 1) {
      const before = state
      const segment = currentSegment(state)
      const phase = runPhase(state, at(second))
      if (phase === 'waiting') {
        state = start(state, at(second))
        script.push({ second, kind: 'start' })
      } else if (phase === 'work' && segment?.ends.by === 'user') {
        second += 7
        state = advance(state, at(second), true).run
        state = finishWork(state, at(second))
        script.push({ second, kind: 'done' })
      } else {
        const left = leadRemaining(state, at(second)) ?? remainingSeconds(state, at(second)) ?? 1
        second += Math.max(1, Math.ceil(left))
      }
      state = advance(state, at(second), true).run
      seen(before, state)
    }

    return { state, second, script, completions }
  }

  function replay(initial: Run, script: Action[], end: number): Run {
    let state = initial
    for (let second = 0; second <= end; second += 1) {
      state = advance(state, at(second), true).run
      for (const action of script.filter((item) => item.second === second)) {
        state = action.kind === 'start' ? start(state, at(second)) : finishWork(state, at(second))
        state = advance(state, at(second), true).run
      }
    }
    return state
  }

  it('plays each of the 117 routines from start to end, the same in one jump as in steps', () => {
    expect(defaultRoutines).toHaveLength(117)
    for (const routine of defaultRoutines) {
      const blocks = createRoutineFromDefault(routine, 'en').blocks
      const initial = make(blocks, 10)
      const played = play(initial)
      expect(played.state.position, routine.id).toBeNull()

      for (const [id, list] of Object.entries(played.state.entries)) {
        list.forEach((entry, index) => {
          expect(entry.done, `${routine.id} ${id}:${index}`).toBe(true)
          expect(played.completions.get(`${id}:${index}`), `${routine.id} ${id}:${index}`).toBe(1)
        })
      }

      expect(replay(initial, played.script, played.second), routine.id).toEqual(played.state)
    }
  })
})
