// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  blockTransitionSeconds,
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
} from './blocks'
import { buildSession } from './workout'
import { catalogExerciseRef, createExercise, type Exercise, type Routine } from './routines'
import type { ActiveWorkout, RoutineBlock } from './routines'
import {
  activityRemaining,
  activitySeconds,
  addRound,
  adjustRest,
  advance,
  blockSeconds,
  canDoLater,
  completeRound,
  cancelActivity,
  createActiveWorkout,
  currentBlock,
  doLater,
  doNow,
  editSet,
  endAmrap,
  finishListBlock,
  laterMove,
  loggedRound,
  nowMove,
  pause,
  removeRound,
  resetBlock,
  restoreBlock,
  restartRound,
  roundRestSeconds,
  roundToConfirm,
  resume,
  sessionRoutine,
  sessionSeconds,
  skipRest,
  snapshotBlock,
  startActivity,
  startBlock,
  startHold,
  startTimedRound,
  toggleSet,
  undoDoLater,
  keepLoggedAway,
  undoLoggedAway,
  type ClockEvent,
} from './workoutClock'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000

function ex(id: string, overrides: Partial<Exercise> = {}): Exercise {
  return createExercise({ id, ref: catalogExerciseRef('push-up'), ...overrides })
}

function started(blocks: RoutineBlock[], order?: string[]): ActiveWorkout {
  const routine: Routine = {
    id: 'r',
    name: 'Test',
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  const workout = { ...createActiveWorkout(routine), readySeconds: 0 }
  return { ...workout, startedAt: T, blockOrder: order ?? workout.blockOrder }
}

/** Ticks every `step` seconds from `from` to `to`, as a page with a ticker would. */
function tick(
  workout: ActiveWorkout,
  from: number,
  to: number,
  step: number,
  attended: boolean,
): { workout: ActiveWorkout; events: ClockEvent[] } {
  let current = workout
  const events: ClockEvent[] = []
  for (let second = from; second <= to; second += step) {
    const result = advance(current, at(second), attended)
    current = result.workout
    events.push(...result.events)
  }
  return { workout: current, events }
}

function done(workout: ActiveWorkout, key: string): number {
  return (workout.entries[key] ?? []).filter((entry) => entry.done).length
}

// A timed circuit: 3 rounds of 30 s, 10 s between rounds, reps so there is no lead-in.
function timedCircuit(overrides: Partial<Parameters<typeof createCircuitBlock>[0]> = {}) {
  return createCircuitBlock({
    id: 'c',
    exercises: [ex('ca')],
    rounds: 3,
    roundDurationSeconds: 30,
    restBetweenRoundsSeconds: 10,
    restBetweenExercisesSeconds: 0,
    ...overrides,
  })
}

function emom(overrides: Partial<Parameters<typeof createEmomBlock>[0]> = {}) {
  return createEmomBlock({
    id: 'e',
    exercises: [ex('ea')],
    rounds: 3,
    everySeconds: 60,
    ...overrides,
  })
}

describe('rest', () => {
  it('starts the next timed round of the block when it ends', () => {
    let workout = started([timedCircuit()])
    workout = startTimedRound(workout, at(0))
    const { workout: after, events } = tick(workout, 0, 41, 1, true)

    expect(events.map((event) => event.type)).toEqual(['round-over', 'rest-over'])
    expect(after.activity).toMatchObject({
      kind: 'round',
      roundIndex: 1,
      startedAt: at(40),
    })
  })

  it('waits for the user after a rest of rep sets', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 2, restSeconds: 60 })
    let workout = started([block])
    workout = toggleSet(workout, at(0), 'sa', 0)
    expect(workout.activity).toMatchObject({ kind: 'rest', seconds: 60, startedAt: at(0) })

    const result = advance(workout, at(75), true)

    expect(result.events).toEqual([{ type: 'rest-over', at: at(60) }])
    expect(result.workout.activity).toBeNull()
  })

  it('does not rest after the last set of the workout', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 1, restSeconds: 60 })
    const workout = toggleSet(started([block]), at(0), 'sa', 0)

    expect(workout.activity).toBeNull()
  })

  it('skips the rest of the first side of a per-side set', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('sa', { perSide: true }),
      sets: 2,
      restSeconds: 60,
    })
    const first = toggleSet(started([block]), at(0), 'sa', 0)
    expect(first.activity).toBeNull()

    expect(toggleSet(first, at(5), 'sa', 1).activity).toMatchObject({ kind: 'rest', seconds: 60 })
  })
})

describe('get ready', () => {
  const leadIn = createIntervalBlock({
    id: 'i',
    rounds: 2,
    work: { metric: 'time', value: 30 },
    restSeconds: 10,
  })

  it('starts the work after Start even when nobody is looking', () => {
    const workout = startTimedRound({ ...started([leadIn]), readySeconds: 10 }, at(0))
    expect(workout.activity).toMatchObject({ kind: 'ready', asked: true, seconds: 10 })

    const result = advance(workout, at(12), false)

    expect(result.events).toEqual([{ type: 'ready-over', started: true, at: at(10) }])
    expect(result.workout.activity).toMatchObject({
      kind: 'round',
      roundIndex: 0,
      startedAt: at(10),
    })
  })

  it('starts the next block between blocks when attended', () => {
    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    const lead = blockTransitionSeconds(first, second) ?? 0
    expect(lead).toBeGreaterThan(0)

    let workout = startTimedRound(started([first, second]), at(0))
    workout = advance(workout, at(30), true).workout
    expect(workout.activity).toMatchObject({ kind: 'ready', asked: false, seconds: lead })

    const result = advance(workout, at(30 + lead + 3), true)
    expect(result.workout.activity).toMatchObject({
      kind: 'block',
      blockId: 'e',
      seconds: 180,
      startedAt: at(30 + lead),
    })
  })

  it('waits for Start between blocks when unattended', () => {
    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    const lead = blockTransitionSeconds(first, second) ?? 0

    let workout = startTimedRound(started([first, second]), at(0))
    const result = advance(workout, at(30 + lead + 5), false)
    workout = result.workout

    expect(result.events.at(-1)).toEqual({
      type: 'ready-over',
      started: false,
      at: at(30 + lead),
    })
    expect(workout.activity).toBeNull()
    expect(workout.autoContinue).toBe(false)
    expect(currentBlock(workout, at(100))?.id).toBe('e')
  })

  it('does not lead into a block that needs setup, has a warm-up or is last', () => {
    const first = timedCircuit({ rounds: 1 })
    const warm = createSetsBlock({
      id: 's',
      exercise: ex('sa'),
      warmup: [{ value: 5, weightKg: null }],
    })
    const afterWarm = advance(startTimedRound(started([first, warm]), at(0)), at(31), true)
    expect(afterWarm.workout.activity).toBeNull()

    const last = advance(startTimedRound(started([first]), at(0)), at(31), true)
    expect(last.workout.activity).toBeNull()
  })

  it('uses the session order, not the routine order', () => {
    const first = timedCircuit({ id: 'a', rounds: 1 })
    const second = emom({ id: 'b' })
    const workout = started([first, second], ['b', 'a'])
    expect(currentBlock(workout, at(0))?.id).toBe('b')

    const running = advance(startBlock(workout, at(0), 'b'), at(180), true)

    // The circuit now comes after the EMOM, so the EMOM leads into it.
    expect(running.workout.activity).toMatchObject({
      kind: 'ready',
      seconds: blockTransitionSeconds(second, first),
    })
  })

  it('waits when a set further up is still undone', () => {
    const up = createSetsBlock({ id: 'u', exercise: ex('ua'), sets: 1 })
    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    const workout = started([up, first, second])

    // The circuit is started by hand while the set before it is undone.
    const running = startActivity(workout, at(0), {
      kind: 'round',
      blockId: 'c',
      roundIndex: 0,
      seconds: 30,
    })
    const after = advance(running, at(31), true)

    expect(after.workout.activity).toBeNull()
    expect(currentBlock(after.workout, at(31))?.id).toBe('u')
  })
})

describe('hold', () => {
  const holdBlock = () =>
    createSetsBlock({
      id: 's',
      exercise: ex('sa', {
        target: { metric: 'time', value: 30, weightKg: null },
      }),
      sets: 2,
      restSeconds: 60,
    })

  it('logs the set when it ends and starts its rest', () => {
    const workout = startHold(started([holdBlock()]), at(0), 'sa', 0)
    expect(workout.activity).toMatchObject({ kind: 'hold', seconds: 30 })

    const result = advance(workout, at(33), true)

    expect(result.events).toEqual([{ type: 'hold-over', key: 'sa', index: 0, at: at(30) }])
    expect(result.workout.entries.sa?.[0]).toMatchObject({ done: true, completedAt: at(30) })
    expect(result.workout.activity).toMatchObject({ kind: 'rest', startedAt: at(30), seconds: 60 })
  })

  it('replaces a rest instead of running on top of it', () => {
    let workout = toggleSet(started([holdBlock()]), at(0), 'sa', 0)
    expect(workout.activity?.kind).toBe('rest')

    workout = startHold(workout, at(10), 'sa', 1)

    expect(workout.activity).toMatchObject({ kind: 'hold', index: 1, startedAt: at(10) })
  })

  it('is cancelled by ticking the set by hand, which then rests', () => {
    let workout = startHold(started([holdBlock()]), at(0), 'sa', 0)
    workout = toggleSet(workout, at(10), 'sa', 0)

    expect(workout.activity).toMatchObject({ kind: 'rest', startedAt: at(10) })
    expect(done(workout, 'sa')).toBe(1)
  })

  it('logs an unattended hold as logged away', () => {
    const workout = startHold(started([holdBlock()]), at(0), 'sa', 0)
    const result = advance(workout, at(40), false)

    expect(result.workout.loggedAway).toEqual({ blockId: 's', sets: [{ key: 'sa', index: 0 }] })
  })
})

describe('round', () => {
  it('logs every exercise, then rests, and goes on to the block after the last one', () => {
    const block = timedCircuit({ exercises: [ex('ca'), ex('cb')], rounds: 2 })
    let workout = startTimedRound(started([block]), at(0))
    const result = tick(workout, 0, 100, 1, true)
    workout = result.workout

    expect(done(workout, 'ca')).toBe(2)
    expect(done(workout, 'cb')).toBe(2)
    expect(workout.activity).toBeNull()
    expect(result.events.map((event) => event.type)).toEqual([
      'round-over',
      'rest-over',
      'round-over',
    ])
  })

  it('starts the next round at once when there is no rest', () => {
    const block = timedCircuit({ restBetweenRoundsSeconds: 0 })
    const workout = startTimedRound(started([block]), at(0))
    const result = advance(workout, at(65), true)

    expect(result.events.map((event) => [event.type, event.at])).toEqual([
      ['round-over', at(30)],
      ['round-over', at(60)],
    ])
    expect(result.workout.activity).toMatchObject({
      kind: 'round',
      roundIndex: 2,
      startedAt: at(60),
    })
  })

  it('logs both sides of a per-side timed set together', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('sa', { perSide: true }),
      sets: 2,
      restSeconds: 20,
      setDurationSeconds: 40,
    })
    const workout = startTimedRound(started([block]), at(0))
    const result = advance(workout, at(41), true)

    expect(done(result.workout, 'sa')).toBe(2)
    expect(result.workout.entries.sa?.map((entry) => entry.done)).toEqual([
      true,
      true,
      false,
      false,
    ])
    expect(result.workout.activity).toMatchObject({ kind: 'rest', seconds: 20 })
  })

  it('only logs what was not ticked by hand during the round', () => {
    const block = timedCircuit({ exercises: [ex('ca'), ex('cb')], rounds: 1 })
    let workout = startTimedRound(started([block]), at(0))
    workout = toggleSet(workout, at(5), 'ca', 0)
    const running = workout.activity
    expect(running).toMatchObject({ kind: 'round' })

    const result = advance(workout, at(31), false)

    expect(result.workout.entries.ca?.[0]?.completedAt).toBe(at(5))
    expect(result.workout.entries.cb?.[0]?.completedAt).toBe(at(30))
    expect(result.workout.loggedAway?.sets).toEqual([{ key: 'cb', index: 0 }])
  })

  it('calls out the exercises of a circuit with cues, once each', () => {
    const timedExercise = (id: string) =>
      ex(id, { target: { metric: 'time', value: 20, weightKg: null } })
    const block = createCircuitBlock({
      id: 'c',
      exercises: [timedExercise('ca'), timedExercise('cb')],
      rounds: 1,
      roundDurationSeconds: 60,
      restBetweenExercisesSeconds: 10,
    })
    const workout = startActivity(started([block]), at(0), {
      kind: 'round',
      blockId: 'c',
      roundIndex: 0,
      seconds: 60,
    })
    const first = advance(workout, at(55), true)

    expect(
      first.events.map((event) => [event.type, event.at, 'cue' in event ? event.cue : null]),
    ).toEqual([
      ['phase', at(20), 'done'],
      ['phase', at(30), 'start'],
      ['phase', at(50), 'done'],
    ])
    expect(advance(first.workout, at(55), true).events).toEqual([])
    expect(first.workout).not.toBe(workout)
  })
})

describe('EMOM', () => {
  it('logs each round when it is due and leads on after the last', () => {
    let workout = started([emom()])
    workout = startBlock(workout, at(0), 'e')
    const result = advance(workout, at(130), true)

    expect(result.events).toEqual([
      { type: 'emom-round', blockId: 'e', roundIndex: 0, at: at(60) },
      { type: 'emom-round', blockId: 'e', roundIndex: 1, at: at(120) },
    ])
    expect(result.workout.entries.e?.map((entry) => entry.completedAt)).toEqual([
      at(60),
      at(120),
      null,
    ])

    const end = advance(result.workout, at(181), true)
    expect(end.events.map((event) => event.type)).toEqual(['emom-round', 'block-over'])
    expect(end.workout.activity).toBeNull()
    expect(end.workout.blockElapsed.e).toBe(180)
  })

  it('never logs a round again after the user unticked it while the clock runs', () => {
    let workout = startBlock(started([emom()]), at(0), 'e')
    workout = advance(workout, at(130), true).workout
    workout = toggleSet(workout, at(135), 'e', 0)
    expect(done(workout, 'e')).toBe(1)

    const result = advance(workout, at(140), true)

    expect(result.events).toEqual([])
    expect(done(result.workout, 'e')).toBe(1)
    expect(result.workout.entries.e?.[0]?.done).toBe(false)
    // The next round is still due on time.
    expect(advance(workout, at(181), true).workout.entries.e?.[2]?.completedAt).toBe(at(180))
  })

  it('reports a round that was ticked early without logging it twice', () => {
    let workout = toggleSet(started([emom()]), at(0), 'e', 1)
    workout = startBlock(workout, at(1), 'e')
    const result = advance(workout, at(130), true)

    expect(result.events.map((event) => event.type)).toEqual(['emom-round', 'emom-round'])
    expect(result.workout.entries.e?.[1]?.completedAt).toBe(at(0))
  })

  it('does not lead on, or repeat get ready, while its own round is undone', () => {
    const first = emom({ id: 'e1', exercises: [ex('ea')], rounds: 2 })
    const second = emom({ id: 'e2', exercises: [ex('eb')], rounds: 1 })
    let workout = startBlock(started([first, second]), at(0), 'e1')
    workout = advance(workout, at(70), true).workout
    workout = toggleSet(workout, at(75), 'e1', 0)

    const end = advance(workout, at(500), true).workout

    expect(end.activity).toBeNull()
    expect(currentBlock(end, at(500))?.id).toBe('e1')
    expect(advance(end, at(900), true).workout).toBe(end)
  })

  it('goes on to the next block when attended', () => {
    const first = emom({ id: 'e1', exercises: [ex('ea')], rounds: 1 })
    const second = emom({ id: 'e2', exercises: [ex('eb')], rounds: 1 })
    const lead = blockTransitionSeconds(first, second) ?? 0
    expect(lead).toBeGreaterThan(0)

    const workout = startBlock(started([first, second]), at(0), 'e1')
    const result = advance(workout, at(60 + lead + 1), true)

    expect(result.workout.activity).toMatchObject({ kind: 'block', blockId: 'e2' })
  })
})

describe('AMRAP', () => {
  it('is marked as run at its end, and rounds can still be set', () => {
    const block = createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 120 })
    let workout = startBlock(started([block]), at(0), 'a')
    workout = addRound(workout, at(50), 'a')

    const result = advance(workout, at(130), true)

    expect(result.events).toEqual([{ type: 'block-over', blockId: 'a', at: at(120) }])
    expect(result.workout.activity).toBeNull()
    expect(blockSeconds(result.workout, 'a', at(130))).toBe(120)
    expect(currentBlock(result.workout, at(130))).toBeUndefined()

    const more = addRound(result.workout, at(135), 'a')
    expect(more.entries.a).toHaveLength(2)
    expect(removeRound(more, 'a').entries.a).toHaveLength(1)
  })

  it('can be ended early', () => {
    const block = createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 120 })
    const workout = endAmrap(startBlock(started([block]), at(0), 'a'), 'a')

    expect(workout.activity).toBeNull()
    expect(workout.blockElapsed.a).toBe(120)
  })
})

describe('for time', () => {
  const block = () =>
    createForTimeBlock({ id: 'f', exercises: [ex('fa')], rounds: 1, timeCapSeconds: 60 })

  it('announces the cap once and leaves the block running', () => {
    const workout = startBlock(started([block()]), at(0), 'f')

    const first = advance(workout, at(61), true)
    expect(first.events).toEqual([{ type: 'cap', blockId: 'f', at: at(60) }])
    expect(first.workout.activity?.kind).toBe('block')

    expect(advance(first.workout, at(500), true).events).toEqual([])
  })

  it('does not announce it again after the clock was stopped and restarted', () => {
    let workout = advance(startBlock(started([block()]), at(0), 'f'), at(100), true).workout
    workout = startActivity(workout, at(100), { kind: 'rest', seconds: 5 })
    expect(workout.blockElapsed.f).toBe(100)

    workout = startBlock(workout, at(110), 'f')
    expect(advance(workout, at(300), true).events).toEqual([])
  })

  it('finishes the whole list and takes it back', () => {
    const ladder = createLadderBlock({ id: 'l', exercises: [ex('la')], scheme: [3, 2, 1] })
    let workout = startBlock(started([ladder]), at(0), 'l')
    workout = toggleSet(workout, at(20), 'la', 0)
    const snapshot = snapshotBlock(workout, at(30), 'l')
    expect(snapshot).not.toBeNull()

    const finished = finishListBlock(workout, at(30), 'l')
    expect(done(finished, 'la')).toBe(3)
    expect(finished.entries.la?.[0]?.completedAt).toBe(at(20))
    expect(finished.entries.la?.[2]?.completedAt).toBe(at(30))
    expect(finished.activity).toBeNull()
    expect(finished.blockElapsed.l).toBe(30)

    const restored = snapshot ? restoreBlock(finished, at(40), snapshot) : finished
    expect(done(restored, 'la')).toBe(1)
    expect(restored.activity).toMatchObject({ kind: 'block', blockId: 'l' })
    expect(blockSeconds(restored, 'l', at(40))).toBe(30)
  })
})

describe('the clock of a list block when its last entry is ticked', () => {
  const ladder = () => createLadderBlock({ id: 'l', exercises: [ex('la')], scheme: [3, 2, 1] })

  it('stops with the time it had, and no rest', () => {
    let workout = startBlock(started([ladder()]), at(0), 'l')
    workout = toggleSet(workout, at(10), 'la', 0)
    workout = toggleSet(workout, at(20), 'la', 1)
    expect(workout.activity).toMatchObject({ kind: 'block', blockId: 'l' })

    workout = toggleSet(workout, at(30), 'la', 2)
    expect(workout.activity).toBeNull()
    expect(workout.autoContinue).toBe(false)
    expect(blockSeconds(workout, 'l', at(90))).toBe(30)
  })

  it('stays stopped after an untick and Start continues from the banked time', () => {
    let workout = startBlock(started([ladder()]), at(0), 'l')
    for (const index of [0, 1, 2]) {
      workout = toggleSet(workout, at(10 + index), 'la', index)
    }
    workout = toggleSet(workout, at(40), 'la', 2)
    expect(workout.activity).toBeNull()
    expect(blockSeconds(workout, 'l', at(60))).toBe(12)

    workout = startBlock(workout, at(60), 'l')
    expect(blockSeconds(workout, 'l', at(70))).toBe(22)
  })

  it('leaves a for-time block without a running clock alone', () => {
    const block = createForTimeBlock({ id: 'f', exercises: [ex('fx')], rounds: 2 })
    let workout = started([block])
    workout = toggleSet(workout, at(5), 'fx', 0)
    workout = toggleSet(workout, at(6), 'fx', 1)
    expect(workout.blockElapsed.f).toBeUndefined()
  })

  it('excludes pauses from the time', () => {
    let workout = startBlock(started([ladder()]), at(0), 'l')
    workout = pause(workout, at(10))
    workout = resume(workout, at(70))
    for (const index of [0, 1, 2]) {
      workout = toggleSet(workout, at(80), 'la', index)
    }
    expect(blockSeconds(workout, 'l', at(200))).toBe(20)
  })

  it('gives the later time after Finish block, Undo and Finish again', () => {
    let workout = startBlock(started([ladder()]), at(0), 'l')
    const snapshot = snapshotBlock(workout, at(30), 'l')
    workout = finishListBlock(workout, at(30), 'l')
    expect(blockSeconds(workout, 'l', at(50))).toBe(30)

    workout = restoreBlock(workout, at(50), snapshot!)
    workout = finishListBlock(workout, at(80), 'l')
    expect(blockSeconds(workout, 'l', at(200))).toBe(60)
  })
})

describe('distance interval', () => {
  const block = () =>
    createIntervalBlock({
      id: 'i',
      rounds: 3,
      work: { metric: 'distance', value: 400 },
      restSeconds: 30,
    })

  it('stops the stopwatch on Done and starts it again when the rest ends', () => {
    let workout = startBlock(started([block()]), at(0), 'i')
    workout = toggleSet(workout, at(95), 'i', 0)

    expect(workout.entries.i?.[0]).toMatchObject({ done: true, durationSeconds: 95 })
    expect(workout.activity).toMatchObject({ kind: 'rest', seconds: 30 })
    expect(workout.blockElapsed.i).toBeUndefined()

    const result = advance(workout, at(150), true)

    expect(result.workout.activity).toMatchObject({ kind: 'block', startedAt: at(125) })
    expect(blockSeconds(result.workout, 'i', at(150))).toBe(25)

    workout = toggleSet(result.workout, at(150), 'i', 1)
    expect(workout.entries.i?.[1]?.durationSeconds).toBe(25)
  })

  it('logs without a time when the stopwatch was never started', () => {
    const workout = toggleSet(started([block()]), at(10), 'i', 0)

    expect(workout.entries.i?.[0]).toMatchObject({ done: true, durationSeconds: null })
    expect(workout.activity).toMatchObject({ kind: 'rest' })
  })
})

describe('timed interval ended early', () => {
  const block = () =>
    createIntervalBlock({
      id: 'i',
      rounds: 2,
      work: { metric: 'time', value: 60 },
      restSeconds: 10,
    })

  it('logs the time worked and rests before the next round', () => {
    let workout = startActivity(started([block()]), at(0), {
      kind: 'round',
      blockId: 'i',
      roundIndex: 0,
      seconds: 60,
    })
    workout = toggleSet(workout, at(25), 'i', 0)

    expect(workout.entries.i?.[0]).toMatchObject({ done: true, durationSeconds: 25 })
    expect(workout.activity).toMatchObject({ kind: 'rest', seconds: 10, startedAt: at(25) })

    const result = advance(workout, at(40), true)
    expect(result.workout.activity).toMatchObject({
      kind: 'round',
      roundIndex: 1,
      startedAt: at(35),
    })
  })

  it('leads into the next interval after the last round, with no rest of its own', () => {
    const first = block()
    const second = createIntervalBlock({
      id: 'j',
      rounds: 1,
      work: { metric: 'time', value: 30 },
      restSeconds: 10,
    })
    const lead = blockTransitionSeconds(first, second) ?? 0
    expect(lead).toBeGreaterThan(0)

    let workout: ActiveWorkout = { ...started([first, second]), readySeconds: 10 }
    workout = toggleSet(startTimedRound(workout, at(0)), at(0), 'i', 0)
    workout = advance(workout, at(100), true).workout
    workout = startActivity(workout, at(100), {
      kind: 'round',
      blockId: 'i',
      roundIndex: 1,
      seconds: 60,
    })
    workout = toggleSet(workout, at(120), 'i', 1)

    expect(workout.activity).toMatchObject({ kind: 'ready', seconds: lead, asked: false })
  })
})

describe('interval Done before the end of the last round', () => {
  it('neither rests nor leads on into a block that needs Start', () => {
    const interval = createIntervalBlock({
      id: 'i',
      rounds: 2,
      work: { metric: 'distance', value: 400 },
      restSeconds: 30,
    })
    const sets = createSetsBlock({ id: 's', exercise: ex('x'), sets: 2, restSeconds: 0 })
    let workout = startBlock(started([interval, sets]), at(0), 'i')
    workout = toggleSet(workout, at(60), 'i', 0)
    workout = advance(workout, at(90), true).workout
    workout = toggleSet(workout, at(150), 'i', 1)

    expect(workout.activity).toBeNull()
    expect(workout.autoContinue).toBe(false)
    expect(advance(workout, at(400), true).workout.activity).toBeNull()
  })
})

describe('timed interval value', () => {
  const block = () =>
    createIntervalBlock({
      id: 'i',
      rounds: 2,
      work: { metric: 'time', value: 60 },
      restSeconds: 10,
    })
  const round = (blockId = 'i') =>
    startActivity(started([block()]), at(0), { kind: 'round', blockId, roundIndex: 0, seconds: 60 })

  it('counts the seconds worked when Done ends the round early, and restores the target on untick', () => {
    let workout = toggleSet(round(), at(26), 'i', 0)
    expect(workout.entries.i?.[0]).toMatchObject({ done: true, durationSeconds: 26, value: 26 })

    workout = toggleSet(workout, at(27), 'i', 0)
    expect(workout.entries.i?.[0]).toMatchObject({ done: false, durationSeconds: null, value: 60 })

    workout = toggleSet(workout, at(30), 'i', 0)
    expect(workout.entries.i?.[0]).toMatchObject({ done: true, value: 60 })
  })

  it('keeps a value edited by hand when the clock did not end the round', () => {
    let workout = toggleSet(started([block()]), at(5), 'i', 0)
    workout = editSet(workout, 'i', 0, { value: 45 })
    workout = toggleSet(workout, at(6), 'i', 0)
    expect(workout.entries.i?.[0]?.value).toBe(45)
  })
})

describe('ticking a for-time list by hand', () => {
  it('runs on until the last tick, which starts no rest and waits for Start', () => {
    const list = createForTimeBlock({ id: 'f', exercises: [ex('fa'), ex('fb')], rounds: 1 })
    const next = createSetsBlock({ id: 's', exercise: ex('x'), sets: 2, restSeconds: 60 })
    let workout = startBlock(started([list, next]), at(0), 'f')

    workout = toggleSet(workout, at(40), 'fa', 0)
    expect(workout.activity).toMatchObject({ kind: 'block', blockId: 'f' })

    workout = toggleSet(workout, at(95), 'fb', 0)
    expect(workout.activity).toBeNull()
    expect(workout.autoContinue).toBe(false)
    expect(workout.blockElapsed.f).toBe(95)
    expect(advance(workout, at(400), true).workout.activity).toBeNull()
  })
})

describe('unticking while a clock runs', () => {
  it('keeps the next rounds starting on their own', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('x'),
      sets: 4,
      restSeconds: 10,
      setDurationSeconds: 30,
    })
    let workout = startActivity(started([block]), at(0), {
      kind: 'round',
      blockId: 's',
      roundIndex: 0,
      seconds: 30,
    })
    workout = advance(workout, at(45), true).workout
    workout = toggleSet(workout, at(46), 'x', 0)
    workout = toggleSet(workout, at(47), 'x', 0)
    workout = advance(workout, at(85), true).workout

    expect(workout.activity).toMatchObject({ kind: 'round', roundIndex: 2 })
  })
})

describe('catching up', () => {
  const routine = () => [
    timedCircuit({ exercises: [ex('ca'), ex('cb')], rounds: 4 }),
    emom({ rounds: 3 }),
  ]

  it('gives the same result in one call as in many small ticks', () => {
    for (const attended of [true, false]) {
      const workout = startTimedRound(started(routine()), at(0))
      const many = tick(workout, 0, 600, 1, attended)
      const once = advance(workout, at(600), attended)

      expect(once.workout).toEqual(many.workout)
      expect(once.events).toEqual(many.events)
    }
  })

  it('stamps each transition with the time it was due', () => {
    const workout = startTimedRound(started(routine()), at(0))
    const result = advance(workout, at(600), false)

    expect(result.events.slice(0, 4).map((event) => event.at)).toEqual([
      at(30),
      at(40),
      at(70),
      at(80),
    ])
    expect(result.workout.entries.ca?.map((entry) => entry.completedAt)).toEqual([
      at(30),
      at(70),
      at(110),
      at(150),
    ])
  })

  it('lets unattended blocks finish while the next one waits', () => {
    const workout = startTimedRound(started(routine()), at(0))
    const result = advance(workout, at(600), false)

    expect(done(result.workout, 'ca')).toBe(4)
    expect(done(result.workout, 'ea')).toBe(0)
    expect(result.workout.activity).toBeNull()
    expect(result.workout.loggedAway?.blockId).toBe('c')
    expect(result.workout.loggedAway?.sets).toHaveLength(8)
  })

  it('terminates and is idempotent', () => {
    const workout = startTimedRound(started(routine()), at(0))
    const first = advance(workout, at(5000), true)
    const second = advance(first.workout, at(5000), true)

    expect(second.workout).toBe(first.workout)
    expect(second.events).toEqual([])
  })

  it('returns the same object when nothing is due', () => {
    const workout = startTimedRound(started(routine()), at(0))

    expect(advance(workout, at(10), true).workout).toBe(workout)
  })

  it('catches up as unattended first, then attended', () => {
    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    const lead = blockTransitionSeconds(first, second) ?? 0
    const workout = startTimedRound(started([first, second]), at(0))

    const away = advance(workout, at(30 + lead + 20), false)
    const back = advance(away.workout, at(30 + lead + 20), true)

    expect(back.events).toEqual([])
    expect(back.workout.activity).toBeNull()
  })
})

describe('pause', () => {
  const specs = {
    rest: { kind: 'rest', seconds: 60 },
    ready: { kind: 'ready', seconds: 30, asked: false },
    hold: { kind: 'hold', key: 'sa', index: 0, seconds: 60 },
    round: { kind: 'round', blockId: 'c', roundIndex: 0, seconds: 60 },
    block: { kind: 'block', blockId: 'e', seconds: 180 },
  } as const

  const base = () =>
    started([
      createSetsBlock({
        id: 's',
        exercise: ex('sa', { target: { metric: 'time', value: 60, weightKg: null } }),
      }),
      timedCircuit({ roundDurationSeconds: 60 }),
      emom(),
    ])

  for (const [name, spec] of Object.entries(specs)) {
    it(`freezes a ${name} and gives back the same time left`, () => {
      let workout = startActivity(base(), at(0), spec)
      const before = activityRemaining(workout, at(20))

      workout = pause(workout, at(20))
      expect(activityRemaining(workout, at(900))).toBe(before)
      expect(sessionSeconds(workout, at(900))).toBe(20)

      expect(advance(workout, at(900), true).workout).toBe(workout)
      expect(advance(workout, at(900), true).events).toEqual([])

      workout = resume(workout, at(920))
      expect(activityRemaining(workout, at(920))).toBe(before)
      expect(sessionSeconds(workout, at(920))).toBe(20)
      expect(activityRemaining(workout, at(930))).toBe((before ?? 0) - 10)
    })
  }

  it('ignores a second pause', () => {
    const workout = pause(started([timedCircuit()]), at(10))

    expect(pause(workout, at(50))).toBe(workout)
    expect(resume(workout, at(70)).pausedMs).toBe(60_000)
  })

  it('ignores a resume that is not paused, and a pause before Start', () => {
    const workout = started([timedCircuit()])
    expect(resume(workout, at(5))).toBe(workout)

    const notStarted = createActiveWorkout(workout.routine)
    expect(pause(notStarted, at(5))).toBe(notStarted)
  })

  it('counts several pauses out of the session time', () => {
    let workout = started([timedCircuit()])
    workout = resume(pause(workout, at(10)), at(40))
    workout = resume(pause(workout, at(50)), at(60))

    expect(sessionSeconds(workout, at(100))).toBe(60)
  })

  it('resumes when the user starts something', () => {
    let workout = pause(started([timedCircuit()]), at(10))
    workout = startTimedRound(workout, at(30))

    expect(workout.pausedAt).toBeNull()
    expect(workout.pausedMs).toBe(20_000)
  })

  it('logs a set by hand without resuming or resting', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 3, restSeconds: 60 })
    let workout = pause(started([block]), at(10))
    workout = toggleSet(workout, at(20), 'sa', 0)

    expect(done(workout, 'sa')).toBe(1)
    expect(workout.pausedAt).toBe(at(10))
    expect(workout.activity).toBeNull()
  })
})

describe('replacing an activity', () => {
  it('banks the clock of a replaced block', () => {
    const block = createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 300 })
    let workout = startBlock(started([block]), at(0), 'a')
    workout = startActivity(workout, at(45), { kind: 'rest', seconds: 10 })

    expect(workout.blockElapsed.a).toBe(45)
    expect(workout.activity?.kind).toBe('rest')

    workout = startBlock(workout, at(100), 'a')
    expect(workout.activity).toMatchObject({ kind: 'block', startedAt: at(55) })
    expect(workout.blockElapsed.a).toBeUndefined()
    expect(blockSeconds(workout, 'a', at(110))).toBe(55)
  })

  it('banks it on cancel and forgets it on reset', () => {
    const block = createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 300 })
    const running = startBlock(started([block]), at(0), 'a')
    const cancelled = cancelActivity(running, at(30))

    expect(cancelled.blockElapsed.a).toBe(30)
    expect(resetBlock(cancelled, 'a').blockElapsed.a).toBeUndefined()
    expect(resetBlock(running, 'a').activity).toBeNull()
  })

  it('keeps a round or block clock running when a set is ticked by hand', () => {
    const block = timedCircuit({ exercises: [ex('ca'), ex('cb')] })
    const running = startTimedRound(started([block]), at(0))
    const ticked = toggleSet(running, at(5), 'ca', 0)

    expect(ticked.activity).toBe(running.activity)
    expect(done(ticked, 'ca')).toBe(1)

    const clock = startBlock(
      started([emom(), createSetsBlock({ id: 's', exercise: ex('sa') })]),
      at(0),
      'e',
    )
    const also = toggleSet(clock, at(5), 'sa', 0)
    expect(also.activity).toBe(clock.activity)
  })

  it('takes back a tick, cancelling the rest it started', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 3, restSeconds: 60 })
    let workout = toggleSet(started([block]), at(0), 'sa', 0)
    workout = toggleSet(workout, at(70), 'sa', 1)
    expect(workout.activity?.kind).toBe('rest')

    workout = toggleSet(workout, at(75), 'sa', 1)
    expect(workout.activity).toBeNull()
    expect(done(workout, 'sa')).toBe(1)
  })
})

describe('adjusting a rest', () => {
  const base = () =>
    toggleSet(
      started([createSetsBlock({ id: 's', exercise: ex('sa'), sets: 3, restSeconds: 60 })]),
      at(0),
      'sa',
      0,
    )

  it('moves the end by the delta', () => {
    expect(activityRemaining(adjustRest(base(), at(10), 15), at(10))).toBe(65)
    expect(activityRemaining(adjustRest(base(), at(10), -15), at(10))).toBe(35)
  })

  it('ends the rest now when it goes past it, as a skip does', () => {
    const workout = skipRest(base(), at(20))
    const result = advance(workout, at(20), true)

    expect(result.events).toEqual([{ type: 'rest-over', at: at(20) }])
    expect(result.workout.activity).toBeNull()
  })

  it('does nothing without a rest, and starts a countdown block when skipped', () => {
    const idle = started([timedCircuit()])
    expect(adjustRest(idle, at(5), 15)).toBe(idle)

    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    let workout = advance(startTimedRound(started([first, second]), at(0)), at(30), true).workout
    expect(workout.activity?.kind).toBe('ready')

    workout = advance(skipRest(workout, at(35)), at(35), true).workout
    expect(workout.activity).toMatchObject({ kind: 'block', blockId: 'e', startedAt: at(35) })
  })
})

describe('sets logged away', () => {
  it('collects what the clock logged unattended and takes it back', () => {
    const workout = startBlock(started([emom()]), at(0), 'e')
    const away = advance(workout, at(130), false).workout

    expect(away.loggedAway).toEqual({
      blockId: 'e',
      sets: [
        { key: 'e', index: 0 },
        { key: 'e', index: 1 },
      ],
    })

    const undone = undoLoggedAway(away)
    expect(done(undone, 'e')).toBe(0)
    expect(undone.activity).toBeNull()
    expect(undone.loggedAway).toBeNull()
    expect(undone.blockElapsed.e).toBeUndefined()
    expect(advance(undone, at(500), true).events).toEqual([])
  })

  it('keeps what was logged unattended once the user has seen it', () => {
    const workout = startBlock(started([emom()]), at(0), 'e')
    const away = advance(workout, at(130), false).workout

    const kept = keepLoggedAway(away)
    expect(kept).toEqual({ ...away, loggedAway: null })
    expect(keepLoggedAway(kept)).toBe(kept)
  })

  it('resumes an EMOM at its first undone round when earlier ones were done attended', () => {
    const workout = startBlock(started([emom({ rounds: 4 })]), at(0), 'e')
    const attended = advance(workout, at(70), true).workout
    const away = advance(attended, at(190), false).workout
    expect(away.loggedAway?.sets).toEqual([
      { key: 'e', index: 1 },
      { key: 'e', index: 2 },
    ])

    const undone = undoLoggedAway(away)
    expect(undone.blockElapsed.e).toBe(60)

    const resumed = startBlock(undone, at(300), 'e')
    expect(resumed.activity).toMatchObject({ kind: 'block', startedAt: at(240), reported: 1 })
    expect(advance(resumed, at(361), true).events).toEqual([
      { type: 'emom-round', blockId: 'e', roundIndex: 1, at: at(360) },
    ])
  })

  it('collects nothing while attended', () => {
    const workout = startBlock(started([emom()]), at(0), 'e')

    expect(advance(workout, at(130), true).workout.loggedAway).toBeNull()
  })

  it('is cleared by the next logged set or Start', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 3 })
    const away = advance(startBlock(started([emom(), block]), at(0), 'e'), at(70), false).workout
    expect(away.loggedAway).not.toBeNull()

    expect(toggleSet(away, at(80), 'sa', 0).loggedAway).toBeNull()
    expect(startBlock(away, at(80), 'e').loggedAway).toBeNull()
    expect(undoLoggedAway({ ...away, loggedAway: null })).toEqual({ ...away, loggedAway: null })
  })

  it('leaves the block waiting, so later blocks do not start by themselves', () => {
    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    const away = advance(startTimedRound(started([first, second]), at(0)), at(500), false).workout
    const undone = undoLoggedAway(away)

    expect(currentBlock(undone, at(500))?.id).toBe('c')
    expect(advance(undone, at(900), true).workout).toBe(undone)
  })
})

describe('time reading', () => {
  it('measures the session without the pauses', () => {
    const workout = started([timedCircuit()])

    expect(sessionSeconds(workout, at(90))).toBe(90)
    expect(sessionSeconds(createActiveWorkout(workout.routine), at(90))).toBe(0)
  })

  it('measures an activity while it runs', () => {
    const workout = startActivity(started([timedCircuit()]), at(10), { kind: 'rest', seconds: 30 })

    expect(activitySeconds(workout, at(25))).toBe(15)
    expect(activityRemaining(workout, at(25))).toBe(15)
    expect(activityRemaining(workout, at(100))).toBe(0)
    expect(activityRemaining(started([timedCircuit()]), at(5))).toBeNull()
  })
})

describe('doing a block later', () => {
  const setsOf = (id: string, sets = 3) =>
    createSetsBlock({ id, exercise: ex(`${id}x`), sets, restSeconds: 60 })
  const names = (workout: ActiveWorkout) => workout.blockOrder.join(',')
  const current = (workout: ActiveWorkout, seconds = 0) => currentBlock(workout, at(seconds))?.id

  function finish(workout: ActiveWorkout, id: string, seconds = 0): ActiveWorkout {
    let next = workout
    for (let index = 0; index < 3; index += 1) {
      next = toggleSet(next, at(seconds), `${id}x`, index)
    }
    return { ...next, activity: null }
  }

  it('moves the current block to the end and cancels the rest that led to it', () => {
    let workout = started([setsOf('a'), setsOf('b')])
    workout = toggleSet(workout, at(0), 'ax', 0)
    expect(workout.activity?.kind).toBe('rest')

    const later = doLater(workout, at(5))

    expect(names(later)).toBe('b,a')
    expect(current(later, 5)).toBe('b')
    expect(later.activity).toBeNull()
    expect(later.autoContinue).toBe(false)
    expect(done(later, 'ax')).toBe(1)
  })

  it('cancels a countdown into the block too', () => {
    const workout = startActivity(started([setsOf('a'), setsOf('b')]), at(0), {
      kind: 'ready',
      seconds: 10,
      asked: false,
    })

    expect(doLater(workout, at(2)).activity).toBeNull()
  })

  it('is not offered when no other block is unfinished', () => {
    expect(canDoLater(started([setsOf('a')]), at(0))).toBe(false)
    expect(doLater(started([setsOf('a')]), at(0))).toEqual(started([setsOf('a')]))

    const second = finish(started([setsOf('a'), setsOf('b')]), 'b')
    expect(current(second)).toBe('a')
    expect(canDoLater(second, at(0))).toBe(false)
    expect(laterMove(second, at(0))).toBeNull()
  })

  it('is not offered while a round, a hold or a block clock runs', () => {
    const base = started([timedCircuit(), setsOf('b'), emom()])
    const round = startTimedRound(base, at(0))
    expect(round.activity?.kind).toBe('round')
    expect(canDoLater(round, at(1))).toBe(false)

    const hold = startHold(
      started([
        createSetsBlock({
          id: 'h',
          exercise: ex('hx', { target: { metric: 'time', value: 20, weightKg: null } }),
        }),
        setsOf('b'),
      ]),
      at(0),
      'hx',
      0,
    )
    expect(hold.activity?.kind).toBe('hold')
    expect(canDoLater(hold, at(1))).toBe(false)

    const clock = startBlock(started([emom(), setsOf('b')]), at(0), 'e')
    expect(canDoLater(clock, at(1))).toBe(false)
    expect(canDoLater(pause(clock, at(2)), at(3))).toBe(false)

    expect(canDoLater(cancelActivity(clock, at(4)), at(5))).toBe(true)
  })

  it('moves twice, and cycles through every remaining block without getting stuck', () => {
    let workout = started([setsOf('a'), setsOf('b'), setsOf('c')])
    const seen: string[] = []

    for (let index = 0; index < 6; index += 1) {
      seen.push(current(workout) ?? '-')
      expect(canDoLater(workout, at(0))).toBe(true)
      workout = doLater(workout, at(0))
    }

    expect(seen).toEqual(['a', 'b', 'c', 'a', 'b', 'c'])
    expect(names(workout)).toBe('a,b,c')
    expect(names(doLater(doLater(workout, at(0)), at(0)))).toBe('c,a,b')
  })

  it('leaves a block with some sets done to be finished later', () => {
    let workout = started([setsOf('a'), setsOf('b')])
    workout = toggleSet(workout, at(0), 'ax', 0)
    workout = doLater(workout, at(1))
    workout = finish(workout, 'b', 2)

    expect(current(workout, 3)).toBe('a')
    expect(done(workout, 'ax')).toBe(1)
    workout = toggleSet(workout, at(3), 'ax', 1)
    workout = toggleSet(workout, at(4), 'ax', 2)
    expect(current(workout, 5)).toBeUndefined()
  })

  it('keeps what a stopped block clock ran', () => {
    let workout = started([emom(), setsOf('b')])
    workout = startBlock(workout, at(0), 'e')
    workout = cancelActivity(workout, at(30))
    workout = doLater(workout, at(31))

    expect(names(workout)).toBe('b,e')
    expect(blockSeconds(workout, 'e', at(40))).toBe(30)
  })

  it('judges the start of a block by the block that now comes before it', () => {
    // After a bodyweight circuit a barbell one waits for set-up; another bodyweight one starts.
    const squat = createExercise({ id: 'bx', ref: catalogExerciseRef('back-squat') })
    const first = timedCircuit({ id: 'a', rounds: 1 })
    const barbell = timedCircuit({ id: 'b', exercises: [squat], rounds: 1 })
    const third = timedCircuit({ id: 'c', exercises: [ex('cx')], rounds: 1 })
    expect(blockTransitionSeconds(first, barbell)).toBeNull()
    expect(blockTransitionSeconds(first, third)).not.toBeNull()

    const run = (workout: ActiveWorkout) => {
      const begun = startTimedRound(workout, at(0))
      return advance(begun, at(31), true).workout
    }

    expect(run(started([first, barbell, third])).activity).toBeNull()

    const moved = doLater(started([first, barbell, third], ['b', 'a', 'c']), at(0))
    expect(names(moved)).toBe('a,c,b')
    expect(run(moved).activity).toMatchObject({ kind: 'ready', asked: false })
  })

  it('takes finishing a list block back where the block now is', () => {
    const list = createForTimeBlock({ id: 'l', exercises: [ex('lx')], rounds: 2 })
    const workout = doLater(started([setsOf('a'), list]), at(0))
    expect(names(workout)).toBe('l,a')

    const snapshot = snapshotBlock(workout, at(1), 'l')
    const finished = finishListBlock(workout, at(2), 'l')
    expect(current(finished, 3)).toBe('a')

    const restored = restoreBlock(finished, at(4), snapshot!)
    expect(current(restored, 4)).toBe('l')
    expect(names(restored)).toBe('l,a')
  })

  it('takes it back to the old position without undoing work done since', () => {
    let workout = started([setsOf('a'), setsOf('b'), setsOf('c')])
    const move = laterMove(workout, at(0))
    expect(move).toEqual({ blockId: 'a', index: 0 })
    workout = doLater(workout, at(0))
    workout = toggleSet(workout, at(1), 'bx', 0)

    const undone = undoDoLater(workout, move!)
    expect(names(undone)).toBe('a,b,c')
    expect(done(undone, 'bx')).toBe(1)
    expect(current(undone, 2)).toBe('a')
    expect(undoDoLater(undone, { blockId: 'gone', index: 0 })).toBe(undone)
  })

  it('brings a picked block to the front, stopping what runs, and can be taken back', () => {
    let workout = started([setsOf('a'), setsOf('b'), setsOf('c'), setsOf('d')])
    workout = finish(workout, 'a')
    workout = toggleSet(workout, at(0), 'bx', 0)
    workout = startHold(workout, at(1), 'bx', 1)
    const move = nowMove(workout, at(2), 'd')

    const now = doNow(workout, at(2), 'd')
    expect(names(now)).toBe('a,d,b,c')
    expect(current(now, 2)).toBe('d')
    expect(now.activity).toBeNull()
    expect(done(now, 'bx')).toBe(1)
    // Once it is finished, the workout goes on where it was.
    expect(current(finish(now, 'd', 3), 3)).toBe('b')
    expect(names(undoDoLater(now, move!))).toBe('a,b,c,d')
  })

  it('keeps what the clock of the interrupted block ran', () => {
    const amrap = createAmrapBlock({ id: 'am', durationSeconds: 300, exercises: [ex('amx')] })
    const workout = startBlock(started([amrap, setsOf('b')]), at(0), 'am')
    const now = doNow(workout, at(40), 'b')
    expect(current(now, 40)).toBe('b')
    expect(blockSeconds(now, 'am', at(100))).toBe(40)
  })

  it('does nothing for the current block, a finished one or an unknown one', () => {
    const workout = finish(started([setsOf('a'), setsOf('b'), setsOf('c')]), 'a')
    for (const id of ['a', 'b', 'gone']) {
      expect(nowMove(workout, at(1), id)).toBeNull()
      expect(doNow(workout, at(1), id)).toBe(workout)
    }
  })

  it('works while paused, and the pause goes on', () => {
    let workout = startActivity(started([setsOf('a'), setsOf('b')]), at(0), {
      kind: 'rest',
      seconds: 60,
    })
    workout = pause(workout, at(10))
    const later = doLater(workout, at(20))

    expect(names(later)).toBe('b,a')
    expect(later.pausedAt).toBe(at(10))
    expect(later.activity).toBeNull()
    expect(sessionSeconds(resume(later, at(100)), at(100))).toBe(10)
  })

  it('makes the session, its items and its blocks follow the new order', () => {
    let workout = started([setsOf('a', 1), setsOf('b', 1)])
    workout = doLater(workout, at(0))
    workout = toggleSet(workout, at(1), 'bx', 0)
    workout = toggleSet(workout, at(2), 'ax', 0)

    const routine = sessionRoutine(workout)
    expect(routine.blocks.map((block) => block.id)).toEqual(['b', 'a'])
    // The saved copy is untouched.
    expect(workout.routine.blocks.map((block) => block.id)).toEqual(['a', 'b'])

    const session = buildSession({
      blockSeconds: () => 0,
      routine,
      entries: workout.entries,
      startedAt: T,
      finishedAt: at(3),
      durationSeconds: 3,
      plan: null,
      language: 'en',
    })
    expect(session.items.map((item) => item.blockId)).toEqual(['b', 'a'])
  })
})

describe('time to get into position', () => {
  const ready = (workout: ActiveWorkout, seconds = 10): ActiveWorkout => ({
    ...workout,
    readySeconds: seconds,
  })
  const longRounds = () => timedCircuit({ roundDurationSeconds: 300 })

  it('leads into a timed round of any length, and into a restart', () => {
    const workout = startTimedRound(ready(started([longRounds()])), at(0))
    expect(workout.activity).toMatchObject({ kind: 'ready', asked: true, seconds: 10 })

    const running = advance(workout, at(12), false).workout
    expect(running.activity).toMatchObject({ kind: 'round', startedAt: at(10), seconds: 300 })

    const again = restartRound(running, at(100), 'c', 0)
    expect(again.activity).toMatchObject({ kind: 'ready', asked: true, seconds: 10 })
  })

  it('starts at once with 0', () => {
    const workout = startTimedRound(ready(started([longRounds()]), 0), at(0))
    expect(workout.activity).toMatchObject({ kind: 'round', startedAt: at(0) })
  })

  it('also leads into block clocks, and a block clock banks nothing until it runs', () => {
    for (const block of [
      createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 600 }),
      emom(),
      createForTimeBlock({ id: 'f', exercises: [ex('fa')], rounds: 1, timeCapSeconds: null }),
      createLadderBlock({ id: 'l', exercises: [ex('la')], scheme: [3, 2, 1] }),
    ]) {
      const workout = startBlock(ready(started([block])), at(0), block.id)
      expect(workout.activity).toMatchObject({ kind: 'ready', asked: true })
      const running = advance(workout, at(10), false).workout
      expect(running.activity).toMatchObject({
        kind: 'block',
        blockId: block.id,
        startedAt: at(10),
      })
    }
  })

  it('leads into a hold, which starts at the moment the countdown was due', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('plank', { target: { metric: 'time', value: 30, weightKg: null } }),
      sets: 2,
      restSeconds: 0,
    })
    const workout = startHold(ready(started([block])), at(0), 'plank', 0)
    expect(workout.activity).toMatchObject({ kind: 'ready', asked: true })

    const result = advance(workout, at(12), false)
    expect(result.workout.activity).toMatchObject({ kind: 'hold', startedAt: at(10), seconds: 30 })
    expect(done(advance(result.workout, at(41), false).workout, 'plank')).toBe(1)
  })

  it('keeps the time between two blocks that follow on their own, also with 0', () => {
    const first = timedCircuit({ rounds: 1 })
    const second = emom()
    const lead = blockTransitionSeconds(first, second) ?? 0
    for (const seconds of [0, 10]) {
      let workout = startTimedRound(ready(started([first, second]), seconds), at(0))
      workout = advance(workout, at(seconds + 40), true).workout
      expect(workout.activity).toMatchObject({ kind: 'ready', asked: false, seconds: lead })
    }
  })

  it('never adds a countdown to a rest that ends by itself, nor to sets of reps', () => {
    const rest = advance(startTimedRound(ready(started([timedCircuit()]), 0), at(0)), at(41), true)
    expect(rest.workout.activity).toMatchObject({ kind: 'round', roundIndex: 1, startedAt: at(40) })

    const sets = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 2, restSeconds: 20 })
    const ticked = toggleSet(ready(started([sets])), at(0), 'sa', 0)
    expect(advance(ticked, at(30), true).workout.activity).toBeNull()
  })

  describe('Skip rest', () => {
    function resting() {
      const workout = startTimedRound(ready(started([timedCircuit()])), at(0))
      return advance(workout, at(41), true).workout
    }

    it('turns a rest that leads into work into the countdown, at most the rest left', () => {
      const atRest = resting()
      expect(atRest.activity).toMatchObject({ kind: 'rest' })

      const skipped = skipRest(atRest, at(40))
      expect(skipped.activity).toMatchObject({ kind: 'ready', asked: true, seconds: 10 })

      const late = skipRest(atRest, at(45))
      expect(late.activity).toMatchObject({ kind: 'ready', asked: true, seconds: 5 })
    })

    it('is shorter when less of the rest is left', () => {
      expect(skipRest(resting(), at(46)).activity).toMatchObject({ kind: 'ready', seconds: 4 })
    })

    it('starts the work at once when pressed during the countdown', () => {
      const countdown = skipRest(resting(), at(42))
      const now = skipRest(countdown, at(44))
      const result = advance(now, at(44), true)
      expect(result.workout.activity).toMatchObject({ kind: 'round', roundIndex: 1 })
    })

    it('ends the rest at once when nothing follows on the clock', () => {
      const sets = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 2, restSeconds: 60 })
      const atRest = toggleSet(ready(started([sets])), at(0), 'sa', 0)
      const result = advance(skipRest(atRest, at(5)), at(5), true)
      expect(result.workout.activity).toBeNull()
    })

    it('ends the rest at once with 0', () => {
      const atRest = advance(
        startTimedRound(ready(started([timedCircuit()]), 0), at(0)),
        at(31),
        true,
      ).workout
      const result = advance(skipRest(atRest, at(35)), at(35), true)
      expect(result.workout.activity).toMatchObject({ kind: 'round', roundIndex: 1 })
    })
  })

  describe('Resume', () => {
    it('goes through the countdown and then on exactly where a round stopped', () => {
      let workout = startTimedRound(ready(started([longRounds()]), 0), at(0))
      workout = ready(workout)
      workout = pause(workout, at(100))
      workout = resume(workout, at(160))
      expect(workout.activity).toMatchObject({ kind: 'ready', asked: true, seconds: 10 })

      const result = advance(workout, at(175), false).workout
      expect(result.activity).toMatchObject({ kind: 'round', startedAt: at(160 + 10 - 100) })
      expect(activityRemaining(result, at(175))).toBe(300 - 100 - 5)
    })

    it('goes on from where a hold stopped', () => {
      const block = createSetsBlock({
        id: 's',
        exercise: ex('plank', { target: { metric: 'time', value: 60, weightKg: null } }),
        sets: 1,
        restSeconds: 0,
      })
      let workout = startHold(ready(started([block]), 0), at(0), 'plank', 0)
      workout = pause(ready(workout), at(20))
      workout = resume(workout, at(50))
      expect(workout.activity).toMatchObject({ kind: 'ready', asked: true })

      const result = advance(workout, at(65), false).workout
      expect(result.activity).toMatchObject({ kind: 'hold', startedAt: at(40) })
      expect(activityRemaining(result, at(65))).toBe(35)
    })

    it('goes on from where a block clock stopped, counting down or up', () => {
      for (const block of [
        createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 600 }),
        createForTimeBlock({ id: 'f', exercises: [ex('fa')], rounds: 1, timeCapSeconds: null }),
      ]) {
        let workout = startBlock(ready(started([block]), 0), at(0), block.id)
        workout = pause(ready(workout), at(30))
        workout = resume(workout, at(100))
        expect(workout.activity).toMatchObject({ kind: 'ready', asked: true })
        // During the countdown the block keeps what it ran.
        expect(blockSeconds(workout, block.id, at(105))).toBe(30)

        const result = advance(workout, at(120), false).workout
        expect(result.activity).toMatchObject({ kind: 'block', startedAt: at(110 - 30) })
        expect(blockSeconds(result, block.id, at(120))).toBe(40)
      }
    })

    it('just goes on after a rest or a countdown, and with 0', () => {
      const rested = advance(
        startTimedRound(ready(started([timedCircuit()])), at(0)),
        at(41),
        true,
      ).workout
      const paused = pause(rested, at(50))
      expect(resume(paused, at(80)).activity).toMatchObject({ kind: 'rest', startedAt: at(70) })

      const round = pause(startTimedRound(ready(started([longRounds()]), 0), at(0)), at(20))
      expect(resume(round, at(30)).activity).toMatchObject({ kind: 'round', startedAt: at(10) })
    })
  })

  describe('before a block clock', () => {
    function counting() {
      const block = createAmrapBlock({ id: 'a', exercises: [ex('aa')], durationSeconds: 600 })
      const other = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 2, restSeconds: 0 })
      let workout = startBlock(ready(started([block, other]), 0), at(0), 'a')
      workout = ready(stopped(workout))
      return { workout, block }
    }
    const stopped = (workout: ActiveWorkout) => cancelActivity(workout, at(50))

    it('keeps what the clock had run through the countdown, cancel, later, now and pause', () => {
      const { workout } = counting()
      expect(blockSeconds(workout, 'a', at(50))).toBe(50)

      const waiting = startBlock(workout, at(60), 'a')
      expect(waiting.activity).toMatchObject({ kind: 'ready' })
      expect(blockSeconds(waiting, 'a', at(65))).toBe(50)

      expect(blockSeconds(cancelActivity(waiting, at(65)), 'a', at(70))).toBe(50)
      expect(canDoLater(waiting, at(65))).toBe(true)
      expect(blockSeconds(doLater(waiting, at(65)), 'a', at(70))).toBe(50)
      expect(blockSeconds(doNow(waiting, at(65), 's'), 'a', at(70))).toBe(50)

      const paused = pause(waiting, at(65))
      expect(blockSeconds(resume(paused, at(90)), 'a', at(92))).toBe(50)
      const running = advance(resume(paused, at(90)), at(120), false).workout
      expect(blockSeconds(running, 'a', at(120))).toBeGreaterThan(50)
    })
  })

  it('applies each transition at the time it was due, and is idempotent', () => {
    const workout = startTimedRound(ready(started([longRounds()])), at(0))
    const once = advance(workout, at(500), false)
    const twice = advance(once.workout, at(500), false)
    expect(once.events[0]).toEqual({ type: 'ready-over', started: true, at: at(10) })
    expect(once.events.at(-1)).toMatchObject({ type: 'rest-over' })
    expect(twice.events).toEqual([])
    expect(twice.workout).toEqual(once.workout)
  })
})

describe('Done in a timed window', () => {
  const repsSet = (overrides: Partial<Parameters<typeof createSetsBlock>[0]> = {}) =>
    createSetsBlock({
      id: 's',
      exercise: ex('sa'),
      sets: 3,
      restSeconds: 0,
      setDurationSeconds: 120,
      ...overrides,
    })
  const entry = (workout: ActiveWorkout, key: string, index: number) =>
    workout.entries[key]?.[index]

  it('logs a timed set as confirmed and leaves the clock alone', () => {
    const running = startTimedRound(started([repsSet()]), at(0))
    expect(roundToConfirm(running)).not.toBeNull()
    expect(loggedRound(running)).toBeNull()

    const result = completeRound(running, at(50))

    expect(entry(result, 'sa', 0)).toMatchObject({
      done: true,
      confirmed: true,
      completedAt: at(50),
    })
    expect(result.activity).toEqual(running.activity)
    expect(loggedRound(result)).not.toBeNull()
    expect(roundToConfirm(result)).toBeNull()
    expect(roundRestSeconds(result, at(50))).toBe(70)
  })

  it('goes on with that rest after a pause, without a countdown', () => {
    const running = startTimedRound(started([repsSet()]), at(0))
    const logged = { ...completeRound(running, at(50)), readySeconds: 10 }
    const result = resume(pause(logged, at(60)), at(100))

    expect(result.activity?.kind).toBe('round')
    expect(roundRestSeconds(result, at(100))).toBe(60)
  })

  it('starts the next round when it was due', () => {
    const logged = completeRound(startTimedRound(started([repsSet()]), at(0)), at(50))
    const result = advance(logged, at(121), true)

    expect(result.workout.activity).toMatchObject({
      kind: 'round',
      roundIndex: 1,
      startedAt: at(120),
    })
    expect(entry(result.workout, 'sa', 0)?.confirmed).toBe(true)
    expect(entry(result.workout, 'sa', 1)?.done).toBe(false)
    expect(result.events.map((event) => event.type)).toEqual(['round-over'])
  })

  it('catches up after sleeping: Done set stays confirmed, the others are planned', () => {
    const logged = completeRound(startTimedRound(started([repsSet()]), at(0)), at(50))
    const result = advance(logged, at(250), false)

    expect(entry(result.workout, 'sa', 0)).toMatchObject({ confirmed: true, completedAt: at(50) })
    expect(entry(result.workout, 'sa', 1)).toMatchObject({ done: true, confirmed: false })
    expect(result.workout.loggedAway?.sets).toEqual([{ key: 'sa', index: 1 }])
    expect(result.workout.activity).toMatchObject({
      kind: 'round',
      roundIndex: 2,
      startedAt: at(240),
    })
  })

  it('logs a set as planned and unconfirmed when nobody taps Done', () => {
    const result = advance(startTimedRound(started([repsSet()]), at(0)), at(121), true)

    expect(entry(result.workout, 'sa', 0)).toMatchObject({ done: true, confirmed: false })
  })

  it('logs all exercises and sides of a superset round', () => {
    const block = timedCircuit({
      exercises: [ex('ca', { perSide: true }), ex('cb')],
      rounds: 2,
      roundDurationSeconds: 60,
    })
    const running = startTimedRound(started([block]), at(0))
    const result = completeRound(running, at(20))

    expect(result.entries.ca?.slice(0, 2).map((item) => [item.done, item.confirmed])).toEqual([
      [true, true],
      [true, true],
    ])
    expect(entry(result, 'cb', 0)).toMatchObject({ done: true, confirmed: true })
    expect(entry(result, 'cb', 1)?.done).toBe(false)
  })

  it('ends the last round of a block at the end of its window, as today', () => {
    const block = timedCircuit({ rounds: 1, roundDurationSeconds: 30 })
    const next = createSetsBlock({ id: 'n', exercise: ex('na') })
    const logged = completeRound(startTimedRound(started([block, next]), at(0)), at(10))
    const early = advance(logged, at(29), true)
    expect(early.workout.activity).toMatchObject({ kind: 'round' })

    const result = advance(logged, at(30), true)
    const plain = advance(startTimedRound(started([block, next]), at(0)), at(30), true)
    expect(result.workout.activity).toEqual(plain.workout.activity)
    expect(result.events.map((event) => [event.type, event.at])).toEqual([['round-over', at(30)]])
  })

  it('takes Done back with the tick, as confirmed false', () => {
    const logged = completeRound(startTimedRound(started([repsSet()]), at(0)), at(50))
    const result = toggleSet(logged, at(55), 'sa', 0)

    expect(entry(result, 'sa', 0)).toMatchObject({ done: false, confirmed: false })
    expect(result.activity).toEqual(logged.activity)
  })

  it('is not offered to called-out circuits', () => {
    const timed = (id: string) => ex(id, { target: { metric: 'time', value: 20, weightKg: null } })
    const block = createCircuitBlock({
      id: 'c',
      exercises: [timed('ca'), timed('cb')],
      rounds: 1,
      roundDurationSeconds: 60,
      restBetweenExercisesSeconds: 10,
    })
    const running = startTimedRound(started([block]), at(0))

    expect(roundToConfirm(running)).toBeNull()
    expect(completeRound(running, at(5))).toBe(running)
  })
})

describe('Stopping a hold early', () => {
  const timeTarget = (value: number) => ({ metric: 'time' as const, value, weightKg: null })

  it('logs the seconds held of a hold, confirmed, and rests as planned', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('pl', { target: timeTarget(60) }),
      sets: 2,
      restSeconds: 30,
    })
    const holding = startHold(started([block]), at(0), 'pl', 0)
    const result = toggleSet(holding, at(41.6), 'pl', 0)

    expect(result.entries.pl?.[0]).toMatchObject({
      done: true,
      confirmed: true,
      value: 42,
      durationSeconds: 42,
    })
    expect(result.activity).toMatchObject({ kind: 'rest', seconds: 30, startedAt: at(41.6) })
  })

  it('logs at least one second', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('pl', { target: timeTarget(60) }) })
    const result = toggleSet(startHold(started([block]), at(0), 'pl', 0), at(0.2), 'pl', 0)

    expect(result.entries.pl?.[0]?.value).toBe(1)
  })

  it('puts the planned seconds back when unticked', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('pl', { target: timeTarget(60) }) })
    const stopped = toggleSet(startHold(started([block]), at(0), 'pl', 0), at(20), 'pl', 0)
    const result = toggleSet(stopped, at(25), 'pl', 0)

    expect(result.entries.pl?.[0]).toMatchObject({
      done: false,
      confirmed: false,
      value: 60,
      durationSeconds: null,
    })
  })

  it('confirms a hold that ends by itself only while attended', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('pl', { target: timeTarget(30) }),
      restSeconds: 0,
    })
    const holding = startHold(started([block]), at(0), 'pl', 0)

    expect(advance(holding, at(31), true).workout.entries.pl?.[0]?.confirmed).toBe(true)
    expect(advance(holding, at(31), false).workout.entries.pl?.[0]?.confirmed).toBe(false)
  })

  it('stops a timed round of a hold: seconds held, rest until the window and its rest end', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('pl', { target: timeTarget(40) }),
      sets: 2,
      restSeconds: 20,
      setDurationSeconds: 40,
    })
    const running = startTimedRound(started([block]), at(0))
    const logged = completeRound(running, at(25))

    expect(logged.entries.pl?.[0]).toMatchObject({ done: true, confirmed: true, value: 25 })
    expect(roundRestSeconds(logged, at(25))).toBe(15 + 20)

    const next = advance(logged, at(40), true).workout
    expect(next.activity).toMatchObject({ kind: 'rest', seconds: 20, startedAt: at(40) })
    expect(toggleSet(logged, at(30), 'pl', 0).entries.pl?.[0]?.value).toBe(40)
  })

  it('keeps only Pause for a per-side hold in a timed set', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: ex('pl', { perSide: true, target: timeTarget(20) }),
      sets: 1,
      setDurationSeconds: 50,
    })

    expect(roundToConfirm(startTimedRound(started([block]), at(0)))).toBeNull()
  })

  it('confirms a time interval measured while attended', () => {
    const block = createIntervalBlock({
      id: 'i',
      rounds: 1,
      work: { metric: 'time', value: 10 },
      restSeconds: 0,
    })
    const workout = startTimedRound(started([block]), at(0))

    expect(advance(workout, at(11), true).workout.entries.i?.[0]?.confirmed).toBe(true)
    expect(advance(workout, at(11), false).workout.entries.i?.[0]?.confirmed).toBe(false)
  })
})

describe('confirmed on entries and items', () => {
  it('is true when the set is ticked, corrected or rated, and the session carries it', () => {
    const block = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 3, restSeconds: 0 })
    let workout = started([block])
    expect(workout.entries.sa?.every((item) => item.confirmed === false)).toBe(true)

    workout = toggleSet(workout, at(1), 'sa', 0)
    expect(workout.entries.sa?.[0]?.confirmed).toBe(true)
    workout = toggleSet(workout, at(2), 'sa', 1)
    workout = toggleSet(workout, at(3), 'sa', 1)
    expect(workout.entries.sa?.[1]?.confirmed).toBe(false)

    workout = toggleSet(workout, at(4), 'sa', 1)
    workout = {
      ...workout,
      entries: {
        ...workout.entries,
        sa:
          workout.entries.sa?.map((item, index) =>
            index === 1 ? { ...item, confirmed: false } : item,
          ) ?? [],
      },
    }
    workout = editSet(workout, 'sa', 1, { value: 8 })
    expect(workout.entries.sa?.[1]?.confirmed).toBe(true)

    const session = buildSession({
      routine: sessionRoutine(workout),
      entries: workout.entries,
      startedAt: T,
      finishedAt: at(10),
      durationSeconds: 10,
      plan: null,
      language: 'en',
      blockSeconds: () => 0,
    })
    expect(session.items.map((item) => item.confirmed)).toEqual([true, true])
  })
})
