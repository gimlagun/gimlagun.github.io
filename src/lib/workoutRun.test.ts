import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearActiveWorkout, getActiveWorkout, setActiveWorkout } from './activeWorkout'
import { createCircuitBlock, createSetsBlock } from './blocks'
import { catalogExerciseRef, createExercise, type Routine, type RoutineBlock } from './routines'
import { countEvent } from './usage'
import { createActiveWorkout, startTimedRound, startWorkout, toggleSet } from './workoutClock'
import { runAction, syncWorkout } from './workoutRun'

vi.mock('./usage', () => ({ countEvent: vi.fn() }))

const T = 5_000_000
const at = (seconds: number) => T + seconds * 1000

function store(blocks: RoutineBlock[]) {
  const routine: Routine = {
    id: 'r',
    name: 'R',
    description: '',
    blocks,
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
  setActiveWorkout(startWorkout({ ...createActiveWorkout(routine), readySeconds: 0 }, T))
}

const circuit = createCircuitBlock({
  id: 'c',
  exercises: [createExercise({ id: 'ca', ref: catalogExerciseRef('push-up') })],
  rounds: 3,
  roundDurationSeconds: 30,
  restBetweenRoundsSeconds: 10,
  restBetweenExercisesSeconds: 0,
})

afterEach(() => {
  clearActiveWorkout()
  vi.restoreAllMocks()
})

describe('a gap since the last look', () => {
  it('is unattended: a laptop that slept with the page visible logs away, not on screen', () => {
    store([circuit])
    runAction((workout, now) => startTimedRound(workout, now), at(0))
    syncWorkout(true, at(1))

    syncWorkout(true, at(35))
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ key: 'ca', index: 0 }])
  })

  it('does not count a short pause between ticks', () => {
    store([circuit])
    runAction((workout, now) => startTimedRound(workout, now), at(0))
    syncWorkout(true, at(28))

    syncWorkout(true, at(31))
    expect(getActiveWorkout()?.entries.ca?.[0]?.done).toBe(true)
    expect(getActiveWorkout()?.loggedAway).toBeNull()
  })

  it("applies to a tap too: what came due long before it was nobody's to see", () => {
    store([circuit])
    runAction((workout, now) => startTimedRound(workout, now), at(0))

    runAction((workout) => workout, at(35))
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ key: 'ca', index: 0 }])
  })

  it('is unattended for a tap away from the workout page, even right after a tick', () => {
    store([circuit])
    runAction((workout, now) => startTimedRound(workout, now), at(0))
    syncWorkout(false, at(29))

    runAction((workout) => workout, at(31), false)
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ key: 'ca', index: 0 }])
  })
})

describe('syncWorkout', () => {
  it('stores what came due, and writes nothing when nothing did', () => {
    store([circuit])
    runAction((workout, now) => startTimedRound(workout, now), at(0))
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
    runAction((workout, now) => startTimedRound(workout, now), at(0))

    syncWorkout(false, at(35))
    expect(getActiveWorkout()?.loggedAway?.sets).toEqual([{ key: 'ca', index: 0 }])
  })

  it('does nothing without a workout', () => {
    expect(syncWorkout(true, at(0))).toBeNull()
    expect(runAction((workout) => workout, at(0))).toBeNull()
  })
})

describe('runAction', () => {
  it('counts the start of a workout once', () => {
    vi.mocked(countEvent).mockClear()
    store([circuit])
    const started = getActiveWorkout()
    if (started) {
      setActiveWorkout({ ...started, startedAt: null })
    }

    runAction((workout, now) => startWorkout(workout, now), at(0))
    runAction((workout, now) => startTimedRound(workout, now), at(5))

    expect(vi.mocked(countEvent).mock.calls).toEqual([['workout-started']])
  })

  it('brings the workout up to now before changing it, so a due transition keeps its time', () => {
    store([circuit])
    runAction((workout, now) => startTimedRound(workout, now), at(0))

    // The first round ended at 30 s and its rest at 40 s; the user taps at 50 s.
    runAction((workout, now) => toggleSet(workout, now, 'ca', 2), at(50))
    const workout = getActiveWorkout()

    expect(workout?.entries.ca?.[0]?.completedAt).toBe(at(30))
    expect(workout?.activity).toMatchObject({ kind: 'round', roundIndex: 1, startedAt: at(40) })
  })

  it('goes on after the change when the change made something due', () => {
    const sets = createSetsBlock({
      id: 's',
      exercise: createExercise({ id: 'sa', ref: catalogExerciseRef('push-up') }),
      sets: 2,
      restSeconds: 30,
    })
    store([sets])
    runAction((workout, now) => toggleSet(workout, now, 'sa', 0), at(0))
    expect(getActiveWorkout()?.activity?.kind).toBe('rest')

    runAction(
      (workout) => ({
        ...workout,
        activity: workout.activity && { ...workout.activity, startedAt: at(-100) },
      }),
      at(1),
    )
    expect(getActiveWorkout()?.activity).toBeNull()
  })
})
