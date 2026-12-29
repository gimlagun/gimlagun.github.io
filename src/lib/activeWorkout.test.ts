import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearActiveWorkout,
  getActiveWorkout,
  getConflictingWorkout,
  openWorkout,
  setActiveWorkout,
  subscribeActiveWorkout,
} from './activeWorkout'
import { createSetsBlock } from './blocks'
import { catalogExerciseRef, createExercise, type ActiveWorkout, type Routine } from './routines'
import { setReadySeconds } from './readySeconds'
import { startWorkout } from './workoutClock'

function routine(id: string, updatedAt = '2026-01-01T00:00:00.000Z'): Routine {
  return {
    id,
    name: id,
    description: '',
    blocks: [
      createSetsBlock({
        id: `${id}-block`,
        exercise: createExercise({ id: `${id}-ex`, ref: catalogExerciseRef('push-up') }),
        sets: 2,
      }),
    ],
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt,
  }
}

function opened(id: string): ActiveWorkout {
  const workout = openWorkout(id, routine(id), null)
  if (!workout) {
    throw new Error('Nothing opened')
  }
  return workout
}

afterEach(() => {
  clearActiveWorkout()
  vi.restoreAllMocks()
})

describe('the store', () => {
  it('keeps one object until storage changes, and tells subscribers about every write', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeActiveWorkout(listener)
    const workout = openWorkout('a', routine('a'), null)

    expect(listener).toHaveBeenCalledTimes(1)
    expect(getActiveWorkout()).toBe(workout)
    expect(getActiveWorkout()).toBe(getActiveWorkout())

    // Read back from storage, not from the cache.
    window.localStorage.setItem(
      'gimlagun:active-workout',
      window.localStorage.getItem('gimlagun:active-workout') ?? '',
    )
    expect(getActiveWorkout()).toEqual(workout)

    clearActiveWorkout()
    expect(listener).toHaveBeenCalledTimes(2)
    expect(getActiveWorkout()).toBeNull()
    unsubscribe()
    clearActiveWorkout()
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('drops a stored workout that does not fit its own routine', () => {
    const workout = opened('a')
    window.localStorage.setItem(
      'gimlagun:active-workout',
      JSON.stringify({ ...workout, entries: { 'a-ex': [] } }),
    )

    expect(getActiveWorkout()).toBeNull()
  })

  it('keeps a workout the browser refused to store, until storage changes', () => {
    const started = startWorkout(opened('a'), 5)
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    expect(setActiveWorkout(started)).toBe(false)
    expect(getActiveWorkout()?.startedAt).toBe(5)

    vi.restoreAllMocks()
    window.localStorage.removeItem('gimlagun:active-workout')
    expect(getActiveWorkout()).toBeNull()
  })

  it('only reports a workout of another routine once it has started', () => {
    expect(getConflictingWorkout('b')).toBeNull()
    opened('a')
    expect(getConflictingWorkout('b')).toBeNull()

    setActiveWorkout(startWorkout(opened('a'), 5))
    expect(getConflictingWorkout('b')?.routine.id).toBe('a')
    expect(getConflictingWorkout('a')).toBeNull()
  })
})

describe('openWorkout', () => {
  it('lets an unstarted draft follow the saved routine and the plan day', () => {
    const first = openWorkout('a', routine('a'), null)
    expect(openWorkout('a', routine('a'), null)).toBe(first)

    const edited = openWorkout('a', routine('a', '2026-02-01T00:00:00.000Z'), null)
    expect(edited).not.toBe(first)
    expect(edited?.routine.updatedAt).toBe('2026-02-01T00:00:00.000Z')

    const plan = { planId: 'p', planName: 'Plan', weekIndex: 1, weekday: 2 }
    expect(openWorkout('a', routine('a', '2026-02-01T00:00:00.000Z'), plan)?.plan).toEqual(plan)
  })

  it('keeps the loads of a draft that is rebuilt, and replaces another routine unstarted', () => {
    setActiveWorkout({ ...opened('a'), loads: { 'a-ex': 40 } })

    const rebuilt = openWorkout('a', routine('a', '2026-02-01T00:00:00.000Z'), null)
    expect(rebuilt?.loads).toEqual({ 'a-ex': 40 })
    expect(openWorkout('b', routine('b'), null)?.loads).toEqual({})
  })

  it('opens a new draft with the given loads, under the ones already picked', () => {
    expect(openWorkout('a', routine('a'), null, { 'a-ex': 30 })?.loads).toEqual({ 'a-ex': 30 })

    setActiveWorkout({ ...opened('a'), loads: { 'a-ex': 40 } })
    const edited = routine('a', '2026-02-01T00:00:00.000Z')
    expect(openWorkout('a', edited, null, { 'a-ex': 30 })?.loads).toEqual({ 'a-ex': 40 })
  })

  it('resumes a started workout from its own copy, even if the routine changed or is gone', () => {
    const started = startWorkout(opened('a'), 5)
    setActiveWorkout(started)

    expect(openWorkout('a', routine('a', '2026-02-01T00:00:00.000Z'), null)).toBe(started)
    expect(openWorkout('a', undefined, null)).toBe(started)
    expect(getActiveWorkout()?.routine.updatedAt).toBe('2026-01-01T00:00:00.000Z')
  })

  it('has nothing to open without a workout or a saved routine', () => {
    expect(openWorkout('a', undefined, null)).toBeNull()
  })
})

describe('time to get into position', () => {
  it('is taken from the routine or the setting when the draft opens', () => {
    setReadySeconds(15)
    expect(opened('a').readySeconds).toBe(15)

    const own = openWorkout('b', { ...routine('b'), readySeconds: 0 }, null)
    expect(own?.readySeconds).toBe(0)
  })

  it('follows the setting until Start, and is kept from then on', () => {
    setReadySeconds(15)
    opened('a')
    setReadySeconds(5)
    expect(opened('a').readySeconds).toBe(5)

    setActiveWorkout(startWorkout(opened('a'), 1000))
    setReadySeconds(30)
    expect(opened('a').readySeconds).toBe(5)
  })
})
