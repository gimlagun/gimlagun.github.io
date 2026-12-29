import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearActiveWorkout, getActiveWorkout, setActiveWorkout } from './activeWorkout'
import type { Block } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { catalogExerciseRef } from './routines'
import { createRun, start, toggleEntry } from './runClock'
import { currentSegment } from './runTimeline'
import { countEvent } from './usage'
import { playCountdown, runAction, syncWorkout } from './workoutRun'

vi.mock('./usage', () => ({ countEvent: vi.fn() }))

const T = 5_000_000
const at = (seconds: number) => T + seconds * 1000

const exercise = (id: string, seconds: number | null = null) =>
  createExercise({
    id,
    ref: catalogExerciseRef('push-up'),
    targets: [
      seconds === null
        ? createTarget({ metric: 'reps', value: 10 })
        : createTarget({ metric: 'time', value: seconds }),
    ],
  })

function draft(blocks: Block[]) {
  return createRun(
    { id: 'r', name: 'R', description: '', libraryRoutineId: null, blocks, updatedAt: '' },
    { readySeconds: 0 },
  )
}

const store = (blocks: Block[]) => setActiveWorkout(start(draft(blocks), T))

const circuit = createBlock(
  { kind: 'timed', rounds: 3, workSeconds: 30, restSeconds: 10, restBetweenRounds: null },
  { id: 'c', exercises: [exercise('ca')] },
)

let vibrate: ReturnType<typeof vi.fn>

beforeEach(() => {
  vibrate = vi.fn()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
})

afterEach(() => {
  clearActiveWorkout()
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'vibrate')
})

describe('a gap since the last look', () => {
  it('is unattended: a laptop that slept with the page visible logs away, not on screen', () => {
    store([circuit])
    syncWorkout(true, at(1))

    syncWorkout(true, at(35))
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ exerciseId: 'ca', index: 0 }])
  })

  it('does not count a short pause between ticks', () => {
    store([circuit])
    syncWorkout(true, at(28))

    syncWorkout(true, at(31))
    expect(getActiveWorkout()?.entries.ca?.[0]?.done).toBe(true)
    expect(getActiveWorkout()?.loggedAway).toBeNull()
  })

  it("applies to a tap too: what came due long before it was nobody's to see", () => {
    store([circuit])
    syncWorkout(true, at(1))

    runAction((run) => run, at(35))
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ exerciseId: 'ca', index: 0 }])
  })

  it('is unattended for a tap away from the workout page, even right after a tick', () => {
    store([circuit])
    syncWorkout(false, at(29))

    runAction((run) => run, at(31), false)
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ exerciseId: 'ca', index: 0 }])
  })
})

describe('syncWorkout', () => {
  it('stores what came due, and writes nothing when nothing did', () => {
    store([circuit])
    syncWorkout(true, at(1))
    const setItem = vi.spyOn(window.localStorage, 'setItem')

    syncWorkout(true, at(10))
    syncWorkout(true, at(20))
    expect(setItem).not.toHaveBeenCalled()

    syncWorkout(true, at(35))
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(getActiveWorkout()?.entries.ca?.[0]?.done).toBe(true)
  })

  it('logs unattended work as logged away and attended work as plain', () => {
    store([circuit])
    syncWorkout(false, at(35))
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ exerciseId: 'ca', index: 0 }])
  })

  it('does nothing without a workout', () => {
    expect(syncWorkout(true, at(0))).toBeNull()
    expect(runAction((run) => run, at(0))).toBeNull()
  })
})

describe('runAction', () => {
  it('counts the start of a workout once', () => {
    vi.mocked(countEvent).mockClear()
    setActiveWorkout(draft([circuit]))

    runAction((run, now) => start(run, now), at(0))
    runAction((run) => run, at(5))

    expect(vi.mocked(countEvent).mock.calls).toEqual([['workout-started']])
  })

  it('brings the workout up to now before changing it, so a due transition keeps its time', () => {
    store([circuit])

    // The first round ended at 30 s and its rest at 40 s; the user taps at 50 s.
    runAction((run, now) => toggleEntry(run, now, 'ca', 2), at(50))
    const run = getActiveWorkout()

    expect(run?.entries.ca?.[0]?.completedAt).toBe(at(30))
    expect(run?.position?.startedAt).toBe(at(40))
    expect(run?.entries.ca?.[1]?.done).toBe(false)
  })

  it('goes on after the change when the change made something due', () => {
    const sets = createBlock(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
      { id: 's', exercises: [exercise('sa')] },
    )
    store([sets])
    runAction((run, now) => toggleEntry(run, now, 'sa', 0), at(0))
    const resting = getActiveWorkout()
    expect(resting && currentSegment(resting)?.role).toBe('rest')

    runAction(
      (run) => ({
        ...run,
        position: run.position && { ...run.position, startedAt: at(-100) },
      }),
      at(1),
    )
    const after = getActiveWorkout()
    expect(after && currentSegment(after)?.role).toBe('work')
  })
})

describe('playCountdown', () => {
  it('ticks each of the last three seconds once', () => {
    const hold = createBlock(
      { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
      { id: 's', exercises: [exercise('sa', 20)] },
    )
    const run = start(draft([hold]), T)

    for (const second of [10, 17, 17.5, 18, 19, 19.5, 20]) {
      playCountdown(run, at(second))
    }
    // Ticks at 3, 2 and 1 seconds left; the 17.5 s call is the same second as 17.
    expect(vibrate.mock.calls.filter(([pattern]) => pattern[0] === 40)).toHaveLength(3)
    playCountdown(null, at(21))
  })
})
