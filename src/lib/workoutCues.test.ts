import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCircuitBlock, createEmomBlock, createSetsBlock } from './blocks'
import { catalogExerciseRef, createExercise, type RoutineBlock } from './routines'
import { FRESH_EVENT_MS, playClockEvents, playCountdown, secondsToChange } from './workoutCues'
import {
  createActiveWorkout,
  pause,
  startBlock,
  startHold,
  startTimedRound,
  startWorkout,
  type ClockEvent,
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
    libraryId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  return startWorkout(createActiveWorkout(routine), T)
}

let vibrate: ReturnType<typeof vi.fn>

beforeEach(() => {
  vibrate = vi.fn()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'vibrate')
})

describe('playClockEvents', () => {
  const workout = started([createSetsBlock({ id: 's', exercise: ex('sa'), sets: 2 })])
  const holdOver: ClockEvent = { type: 'hold-over', key: 'sa', index: 0, at: at(30) }

  it('plays the cue of an event that just happened', () => {
    playClockEvents(workout, [holdOver], at(30) + FRESH_EVENT_MS)
    expect(vibrate).toHaveBeenCalledTimes(1)
    expect(vibrate).toHaveBeenCalledWith([220])
  })

  it('stays silent about an event older than two seconds, as when catching up', () => {
    playClockEvents(workout, [holdOver], at(30) + FRESH_EVENT_MS + 1)
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('has no cue for the rounds of an EMOM or its end', () => {
    const emom = started([createEmomBlock({ id: 'e', exercises: [ex('ea')], rounds: 2 })])
    playClockEvents(
      emom,
      [
        { type: 'emom-round', blockId: 'e', roundIndex: 0, at: at(0) },
        { type: 'block-over', blockId: 'e', at: at(0) },
      ],
      at(0),
    )
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('starts work after a rest or a countdown, and only nudges when the countdown ends in a wait', () => {
    playClockEvents(workout, [{ type: 'rest-over', at: at(0) }], at(0))
    playClockEvents(workout, [{ type: 'ready-over', started: true, at: at(0) }], at(0))
    expect(vibrate).toHaveBeenCalledTimes(2)
    expect(vibrate.mock.calls.every(([pattern]) => pattern.length > 5)).toBe(true)

    playClockEvents(workout, [{ type: 'ready-over', started: false, at: at(0) }], at(0))
    expect(vibrate).toHaveBeenLastCalledWith([220])
  })
})

describe('secondsToChange and playCountdown', () => {
  it('counts a hold, a rest and an EMOM round, and nothing while paused', () => {
    const hold = startHold(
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
    expect(secondsToChange(hold, at(17))).toBe(3)
    expect(secondsToChange(pause(hold, at(17)), at(100))).toBeNull()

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

  it('ticks each of the last three seconds once', () => {
    const hold = startHold(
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
      playCountdown(hold, at(second))
    }
    // Ticks at 3, 2 and 1 seconds left; the 17.5 s call is the same second as 17.
    expect(vibrate.mock.calls.filter(([pattern]) => pattern[0] === 40)).toHaveLength(3)
    playCountdown(null, at(21))
  })
})
