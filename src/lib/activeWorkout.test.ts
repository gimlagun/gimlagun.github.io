import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearActiveWorkout,
  getActiveWorkout,
  getConflictingWorkout,
  openWorkout,
  setActiveWorkout,
  subscribeActiveWorkout,
} from './activeWorkout'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { setReadySeconds } from './readySeconds'
import { catalogExerciseRef, loadRoutines, type Routine } from './routines'
import { start } from './runClock'
import type { Run } from './runState'

function routine(
  id: string,
  updatedAt = '2026-01-01T00:00:00.000Z',
  weightKg: number | null = null,
): Routine {
  return {
    id,
    name: id,
    description: '',
    blocks: [
      createBlock(
        { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
        {
          id: `${id}-block`,
          exercises: [
            createExercise({
              id: `${id}-ex`,
              ref: catalogExerciseRef('push-up'),
              targets: [createTarget({ weightKg })],
            }),
          ],
        },
      ),
    ],
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt,
  }
}

function opened(id: string): Run {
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

  it('reads back a workout of a routine stored before the library existed', () => {
    const early: Partial<Routine> = routine('early')
    delete early.libraryRoutineId
    localStorage.setItem('gimlagun:routines', JSON.stringify([early]))
    const [stored] = loadRoutines()
    const workout = stored && openWorkout('early', stored, null)
    if (!workout) {
      throw new Error('Nothing opened')
    }
    setActiveWorkout(start(workout, 1000))
    // Another page load knows only what storage has.
    const raw = localStorage.getItem('gimlagun:active-workout') ?? ''
    clearActiveWorkout()
    localStorage.setItem('gimlagun:active-workout', raw)

    expect(getActiveWorkout()?.routine.id).toBe('early')
    localStorage.removeItem('gimlagun:routines')
  })

  it('drops a stored workout that does not fit its own routine', () => {
    const workout = opened('a')
    window.localStorage.setItem(
      'gimlagun:active-workout',
      JSON.stringify({ ...workout, entries: { 'a-ex': [] } }),
    )

    expect(getActiveWorkout()).toBeNull()
  })

  it('drops one whose entries are on the wrong side, or whose position is not in its timeline', () => {
    const workout = opened('a')
    const store = (value: unknown) =>
      window.localStorage.setItem('gimlagun:active-workout', JSON.stringify(value))

    store(workout)
    expect(getActiveWorkout()).toEqual(workout)

    const entries = workout.entries['a-ex'] ?? []
    store({ ...workout, entries: { 'a-ex': entries.map((entry) => ({ ...entry, side: 'left' })) } })
    expect(getActiveWorkout()).toBeNull()

    store({ ...workout, position: { ...workout.position, segmentId: 'nowhere' } })
    expect(getActiveWorkout()).toBeNull()
  })

  it('drops one written by the old model, which the upgrade at start would have converted', () => {
    window.localStorage.setItem(
      'gimlagun:active-workout',
      JSON.stringify({ routine: { id: 'a', blocks: [{ id: 'b', kind: 'sets' }] }, activity: null }),
    )

    expect(getActiveWorkout()).toBeNull()
  })

  it('keeps a workout the browser refused to store, until storage changes', () => {
    const started = start(opened('a'), 5)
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

    setActiveWorkout(start(opened('a'), 5))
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
    setActiveWorkout({ ...opened('a'), loads: { 'a-ex': [40, 45] } })

    const rebuilt = openWorkout('a', routine('a', '2026-02-01T00:00:00.000Z'), null)
    expect(rebuilt?.loads).toEqual({ 'a-ex': [40, 45] })
    expect(openWorkout('b', routine('b'), null)?.loads).toEqual({})
  })

  it('keeps the loads of a draft target by target, except where the routine asks for another weight', () => {
    const exercise = createExercise({
      id: 'a-ex',
      ref: catalogExerciseRef('back-squat'),
      targets: [createTarget({ weightKg: 60 }), createTarget({ weightKg: 70 })],
    })
    const pyramid = (weights: [number, number], updatedAt: string): Routine => {
      const base = routine('a', updatedAt)
      const block = createBlock(
        { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
        {
          id: 'a-block',
          exercises: [
            {
              ...exercise,
              targets: weights.map((weightKg) => createTarget({ weightKg })),
            },
          ],
        },
      )
      return { ...base, blocks: [block] }
    }

    openWorkout('a', pyramid([60, 70], '2026-01-01T00:00:00.000Z'), null)
    const picked = { ...(getActiveWorkout() as Run), loads: { 'a-ex': [62.5, 72.5] } }
    setActiveWorkout(picked)

    // The second weight is now another one in the routine: it wins; the first pick stays.
    const edited = openWorkout('a', pyramid([60, 75], '2026-02-01T00:00:00.000Z'), null)
    expect(edited?.loads).toEqual({ 'a-ex': [62.5, 75] })

    // Nothing is left to keep when the routine asks for what was picked.
    setActiveWorkout({ ...(edited as Run), loads: { 'a-ex': [60, 75] } })
    expect(openWorkout('a', pyramid([60, 75], '2026-03-01T00:00:00.000Z'), null)?.loads).toEqual({})
  })

  it('opens a new draft with the given loads, under the ones already picked', () => {
    expect(openWorkout('a', routine('a'), null, { 'a-ex': [30] })?.loads).toEqual({ 'a-ex': [30] })

    setActiveWorkout({ ...opened('a'), loads: { 'a-ex': [40] } })
    const edited = routine('a', '2026-02-01T00:00:00.000Z')
    expect(openWorkout('a', edited, null, { 'a-ex': [30] })?.loads).toEqual({ 'a-ex': [40] })
  })

  it('resumes a started workout from its own copy, even if the routine changed or is gone', () => {
    const started = start(opened('a'), 5)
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

    setActiveWorkout(start(opened('a'), 1000))
    setReadySeconds(30)
    expect(opened('a').readySeconds).toBe(5)
  })
})
