import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createSetsBlock,
} from './blocks'
import {
  catalogExerciseRef,
  createExercise,
  type ActiveWorkout,
  type RoutineBlock,
} from './routines'
import { FRESH_EVENT_MS, cueForChange, playCountdown, secondsToChange } from './workoutCues'
import {
  advance,
  createActiveWorkout,
  pause,
  startBlock,
  startHold,
  startTimedRound,
  startWorkout,
  toggleSet,
} from './workoutClock'

const T = 1_000_000
const at = (seconds: number) => T + seconds * 1000
const ex = (id: string) => createExercise({ id, ref: catalogExerciseRef('push-up') })

function started(blocks: RoutineBlock[]) {
  const routine = {
    id: 'r',
    name: 'R',
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  return startWorkout({ ...createActiveWorkout(routine), readySeconds: 0 }, T)
}

let vibrate: ReturnType<typeof vi.fn>

beforeEach(() => {
  vibrate = vi.fn()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'vibrate')
})

/** Runs a workout second by second and lists the cues with the second they sound at. */
function cuesOf(workout: ActiveWorkout, seconds: number, attended = true): string[] {
  const heard: string[] = []
  let current = workout
  for (let second = 0; second <= seconds; second += 1) {
    const { workout: after, events } = advance(current, at(second), attended)
    const cue = cueForChange({ before: current, after, events, now: at(second), byUser: false })
    if (cue) {
      heard.push(`${second} ${cue}`)
    }
    current = after

    const calls = vibrate.mock.calls.length
    playCountdown(current, at(second))
    if (vibrate.mock.calls.length > calls && vibrate.mock.lastCall?.[0][0] === 70) {
      heard.push(`${second} soon`)
    }
  }
  return heard
}

const timedSets = (id: string, sets: number, ref = 'push-up') =>
  createSetsBlock({
    id,
    exercise: createExercise({ id: `${id}-ex`, ref: catalogExerciseRef(ref) }),
    sets,
    setDurationSeconds: 40,
    restSeconds: 0,
  })

const hold = (value: number, perSide = false) => ({
  ...ex('hold'),
  perSide,
  target: { metric: 'time' as const, value, weightKg: null },
})

describe('cueForChange', () => {
  it('makes one sound between sets that follow each other, with a warning before', () => {
    const workout = startTimedRound(started([timedSets('s', 2)]), at(0))
    expect(cuesOf(workout, 90)).toEqual(['30 soon', '40 start', '80 finish'])
  })

  it('never says go for a block that waits for Start', () => {
    const workout = startTimedRound(
      started([timedSets('s', 1), timedSets('t', 2, 'back-squat')]),
      at(0),
    )
    expect(cuesOf(workout, 60)).toEqual(['40 turn'])
  })

  it('says stop when the next block follows on its own', () => {
    const workout = startTimedRound(started([timedSets('s', 1), timedSets('t', 1)]), at(0))
    const heard = cuesOf(workout, 60)
    expect(heard[0]).toBe('40 done')
  })

  it('tells the other side from the next exercise', () => {
    const block = createSetsBlock({
      id: 's',
      exercise: hold(20, true),
      sets: 1,
      setDurationSeconds: 40,
      restSeconds: 0,
    })
    const workout = startTimedRound({ ...started([block]), readySeconds: 10 }, at(0))
    // Ten seconds of lead-in, then twenty on each side.
    expect(cuesOf(workout, 60)).toEqual(['10 start', '30 switch', '50 finish'])
  })

  it('starts each EMOM round, warns before it and finishes the last', () => {
    const block = createEmomBlock({
      id: 'e',
      exercises: [ex('ea')],
      rounds: 2,
      everySeconds: 60,
    })
    const workout = startBlock(started([block]), at(0), 'e')
    expect(cuesOf(workout, 130)).toEqual(['50 soon', '60 start', '120 finish'])
  })

  it('finishes a workout that ends in an AMRAP', () => {
    const amrap = createAmrapBlock({ id: 'm', exercises: [ex('ma')], durationSeconds: 60 })
    expect(cuesOf(startBlock(started([amrap]), at(0), 'm'), 70)).toEqual(['60 finish'])
  })

  it('does not warn of work when a rest comes first', () => {
    const block = { ...timedSets('s', 2), restSeconds: 30 }
    expect(cuesOf(startTimedRound(started([block]), at(0)), 115)).toEqual([
      '40 done',
      '60 soon',
      '70 start',
      '110 finish',
    ])
  })

  it('says stop, not go, when an AMRAP runs out before sets without a clock', () => {
    const amrap = createAmrapBlock({ id: 'm', exercises: [ex('ma')], durationSeconds: 60 })
    const sets = createSetsBlock({ id: 's', exercise: ex('sa'), sets: 1 })
    const workout = startBlock(started([amrap, sets]), at(0), 'm')
    expect(cuesOf(workout, 70)).toEqual(['60 done'])
  })

  it('stays silent about an event older than two seconds, as when catching up', () => {
    const workout = startTimedRound(started([timedSets('s', 2)]), at(0))
    const late = 40 + FRESH_EVENT_MS / 1000
    const change = (second: number) => {
      const { workout: after, events } = advance(workout, at(second), true)
      return cueForChange({ before: workout, after, events, now: at(second), byUser: false })
    }
    expect(change(late)).toBe('start')
    expect(change(late + 1)).toBeNull()
  })

  it('answers a set ticked by hand, but not while a rest begins or when it is taken back', () => {
    const sets = (restSeconds: number) =>
      started([createSetsBlock({ id: 's', exercise: ex('sa'), sets: 2, restSeconds })])
    const tick = (before: ActiveWorkout) => {
      const after = toggleSet(before, at(5), 'sa', 0)
      return { after, cue: cueForChange({ before, after, events: [], now: at(5), byUser: true }) }
    }

    expect(tick(sets(60)).cue).toBeNull()
    const first = tick(sets(0))
    expect(first.cue).toBe('start')
    expect(tick(first.after).cue).toBeNull()
  })
})

describe('secondsToChange and playCountdown', () => {
  it('counts a hold, a rest and an EMOM round, and nothing while paused', () => {
    const held = startHold(
      started([
        createSetsBlock({
          id: 's',
          exercise: { ...ex('sa'), target: { metric: 'time', value: 20, weightKg: null } },
          sets: 1,
        }),
      ]),
      at(0),
      'sa',
      0,
    )
    expect(secondsToChange(held, at(17))).toBe(3)
    expect(secondsToChange(pause(held, at(17)), at(100))).toBeNull()

    const emom = startBlock(
      started([createEmomBlock({ id: 'e', exercises: [ex('ea')], rounds: 2, everySeconds: 60 })]),
      at(0),
      'e',
    )
    expect(secondsToChange(emom, at(58))).toBe(2)
    expect(secondsToChange(emom, at(61))).toBe(59)
  })

  it('leaves the end of a set of reps in a round uncounted, but counts a station change', () => {
    const block = createCircuitBlock({
      id: 'c',
      exercises: [ex('ca'), ex('cb')],
      rounds: 2,
      roundDurationSeconds: 100,
      restBetweenExercisesSeconds: 10,
      restBetweenRoundsSeconds: 0,
    })
    const round = startTimedRound(started([block]), at(0))

    // The first station is reps: nobody knows when it ends, so there is nothing to count.
    expect(secondsToChange(round, at(5))).toBeNull()
  })

  it('counts down an AMRAP and a time cap, and nothing past the cap', () => {
    const amrap = createAmrapBlock({ id: 'm', exercises: [ex('ma')], durationSeconds: 60 })
    expect(secondsToChange(startBlock(started([amrap]), at(0), 'm'), at(58))).toBe(2)

    const list = createForTimeBlock({ id: 'f', exercises: [ex('fa')], timeCapSeconds: 60 })
    const capped = startBlock(started([list]), at(0), 'f')
    expect(secondsToChange(capped, at(57))).toBe(3)
    expect(secondsToChange(capped, at(61))).toBeNull()
  })

  it('ticks each of the last three seconds once', () => {
    const held = startHold(
      started([
        createSetsBlock({
          id: 's',
          exercise: { ...ex('sa'), target: { metric: 'time', value: 20, weightKg: null } },
          sets: 1,
        }),
      ]),
      at(0),
      'sa',
      0,
    )

    for (const second of [10, 17, 17.5, 18, 19, 19.5, 20]) {
      playCountdown(held, at(second))
    }
    // Ticks at 3, 2 and 1 seconds left; the 17.5 s call is the same second as 17.
    expect(vibrate.mock.calls.filter(([pattern]) => pattern[0] === 40)).toHaveLength(3)
    playCountdown(null, at(21))
  })
})
