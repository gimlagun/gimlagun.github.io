import { afterEach, describe, expect, it, vi } from 'vitest'
import { readQuarantine } from '../persistence'
import { loadRoutines, loadSessions } from '../routines'
import { readAllRaw, readRaw, writeJson } from '../storage'
import type { WorkoutSession as StoredSession } from '../routines'
import { isRoutine as isStoredRoutine, isWorkoutSession as isStoredSession } from '../validators'
import { loadSyncState, saveSyncState } from '../syncState'
import { emptyData, emptyMeta, touchMeta, type SyncData } from '../syncMerge'
import { finishedOn, libraryAsSaved, START } from './fixtures'
import { createActiveWorkout } from './oldEngine'
import type { ActiveWorkout } from './oldModel'
import { upgradeRoutine, upgradeSession } from './upgradeRecords'
import { upgradeStoredData } from './upgradeStorage'

afterEach(() => {
  vi.restoreAllMocks()
})

const routines = libraryAsSaved().slice(0, 5)
const sessions = routines.slice(0, 3).map((routine) => finishedOn(routine))

const stored = (key: string): unknown[] => JSON.parse(readRaw(key) ?? 'null') as unknown[]

function storeOld() {
  writeJson('routines', routines)
  writeJson('sessions', sessions)
}

/** A full storage: it takes back what it held, and nothing else. */
function refuseNewData(held: Record<string, string>) {
  const original = window.localStorage.setItem.bind(window.localStorage)
  vi.spyOn(window.localStorage, 'setItem').mockImplementation((key, value) => {
    if (held[key.replace('gimlagun:', '')] !== value && key !== 'gimlagun:quarantine') {
      throw new Error('quota')
    }
    original(key, value)
  })
}

/** Counts every write that reaches the storage. */
function watchWrites() {
  return vi.spyOn(window.localStorage, 'setItem')
}

describe('upgradeStoredData', () => {
  it('does nothing, and writes nothing, with nothing stored', () => {
    const writes = watchWrites()
    expect(upgradeStoredData()).toBe('nothing')
    expect(writes).not.toHaveBeenCalled()
    expect(readAllRaw()).toEqual({})
  })

  it('does nothing with data that is already new', () => {
    writeJson(
      'routines',
      routines.map((routine) => upgradeRoutine(JSON.parse(JSON.stringify(routine)))),
    )
    writeJson('sessions', [])
    const before = readAllRaw()
    const writes = watchWrites()

    expect(upgradeStoredData()).toBe('nothing')
    expect(writes).not.toHaveBeenCalled()
    expect(readAllRaw()).toEqual(before)
  })

  it('converts routines and sessions, and the second run changes nothing', () => {
    storeOld()
    writeJson('theme', 'dark')

    expect(upgradeStoredData()).toBe('done')
    expect(stored('routines').map((routine) => isStoredRoutine(routine))).toEqual(
      routines.map(() => true),
    )
    expect(stored('sessions').every(isStoredSession)).toBe(true)
    expect(readRaw('theme')).toBe('"dark"')

    const after = readAllRaw()
    const writes = watchWrites()
    expect(upgradeStoredData()).toBe('nothing')
    expect(writes).not.toHaveBeenCalled()
    expect(readAllRaw()).toEqual(after)
  })

  it('stores what the conversion gives, in the same order', () => {
    storeOld()
    upgradeStoredData()

    const expected = routines.map((routine) => upgradeRoutine(JSON.parse(JSON.stringify(routine))))
    expect(stored('routines')).toEqual(expected)
    expect(stored('sessions')).toEqual(
      sessions.map((session) => upgradeSession(JSON.parse(JSON.stringify(session)))),
    )
  })

  it('puts everything back when a write is refused', () => {
    storeOld()
    writeJson('theme', 'dark')
    const before = readAllRaw()

    const original = window.localStorage.setItem.bind(window.localStorage)
    let refused = false
    vi.spyOn(window.localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'gimlagun:sessions' && !refused) {
        refused = true
        throw new Error('quota')
      }
      original(key, value)
    })

    expect(upgradeStoredData()).toBe('failed')
    expect(refused).toBe(true)
    expect(readAllRaw()).toEqual(before)

    // Once storage takes it, the same data converts.
    expect(upgradeStoredData()).toBe('done')
  })

  it('still shows everything when the upgrade could not write, and sets nothing aside', () => {
    storeOld()
    const before = readAllRaw()
    refuseNewData(before)

    expect(upgradeStoredData()).toBe('failed')
    expect(readAllRaw()).toEqual(before)

    // Reading converts in memory, so the old records are listed all the same.
    expect(loadRoutines().map((routine) => routine.id)).toEqual(routines.map(({ id }) => id))
    expect(loadSessions().map((session) => session.id)).toEqual(sessions.map(({ id }) => id))
    expect(loadRoutines().every((routine) => isStoredRoutine(routine))).toBe(true)
    expect(loadSessions().every(isStoredSession)).toBe(true)
    expect(loadSessions().flatMap((session) => session.items)).toHaveLength(
      sessions.flatMap((session) => session.items).length,
    )
    expect(readQuarantine()).toEqual([])
    expect(readAllRaw()).toEqual(before)
  })

  it('sets aside only what nothing can read, also when it could not write', () => {
    const broken = { id: 'broken', blocks: 'nope' }
    writeJson('routines', [broken, ...routines])
    refuseNewData(readAllRaw())

    expect(upgradeStoredData()).toBe('failed')
    expect(loadRoutines()).toHaveLength(routines.length)
    // The one nobody can read is kept apart, as it always was.
    expect(readQuarantine()).toHaveLength(1)
    expect(JSON.parse(readQuarantine()[0]?.raw ?? '[]')).toEqual([broken])
  })

  it('puts everything back when the sync state is refused, keeping the workout too', () => {
    storeOld()
    const data = { ...emptyData(), routines, sessions } as unknown as SyncData
    saveSyncState({
      connected: true,
      sessionId: 'session',
      meta: touchMeta(emptyMeta(), data, START),
      remote: { id: 'file', md5: 'abc' },
      dirty: false,
      lastSyncedAt: '2025-03-01T00:00:00.000Z',
    })
    const before = readAllRaw()

    const original = window.localStorage.setItem.bind(window.localStorage)
    let refused = false
    vi.spyOn(window.localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'gimlagun:sync' && !refused) {
        refused = true
        throw new Error('quota')
      }
      original(key, value)
    })

    expect(upgradeStoredData()).toBe('failed')
    expect(readAllRaw()).toEqual(before)
  })

  it('leaves unreadable items in the list, untouched and in place', () => {
    const broken = { id: 'broken', blocks: 'nope' }
    writeJson('routines', [broken, routines[0], 'text', routines[1], null])
    writeJson('sessions', [{ id: 'nope' }, sessions[0]])

    expect(upgradeStoredData()).toBe('done')
    const list = stored('routines')
    expect(list).toHaveLength(5)
    expect(list[0]).toEqual(broken)
    expect(list[2]).toBe('text')
    expect(list[4]).toBeNull()
    expect(isStoredRoutine(list[1])).toBe(true)
    expect(isStoredRoutine(list[3])).toBe(true)
    expect(stored('sessions')[0]).toEqual({ id: 'nope' })
    expect(isStoredSession(stored('sessions')[1])).toBe(true)
  })

  it('leaves invalid JSON and values that are not lists alone', () => {
    window.localStorage.setItem('gimlagun:sessions', '{not json')
    writeJson('routines', routines)
    expect(upgradeStoredData()).toBe('done')
    expect(readRaw('sessions')).toBe('{not json')

    window.localStorage.setItem('gimlagun:routines', '{"not":"a list"}')
    window.localStorage.setItem('gimlagun:sessions', 'also not json')
    const before = readAllRaw()
    expect(upgradeStoredData()).toBe('nothing')
    expect(readAllRaw()).toEqual(before)
  })

  describe('the workout in progress', () => {
    const routine = routines[0] as (typeof routines)[number]
    const firstEntries = (workout: ActiveWorkout, count: number): ActiveWorkout => {
      let left = count
      const entries = Object.fromEntries(
        Object.entries(workout.entries).map(([key, list]) => [
          key,
          list.map((entry) =>
            left-- > 0
              ? { ...entry, done: true, completedAt: START + (count - left) * 60_000 }
              : entry,
          ),
        ]),
      )
      return { ...workout, entries }
    }

    const running = (sets: number, pausedMs = 0): ActiveWorkout =>
      firstEntries({ ...createActiveWorkout(routine), startedAt: START, pausedMs }, sets)

    it('becomes the first session of the history, and its key goes', () => {
      writeJson('sessions', sessions)
      writeJson('active-workout', running(2, 30_000))

      expect(upgradeStoredData()).toBe('done')
      expect(readRaw('active-workout')).toBeNull()

      const list = stored('sessions') as StoredSession[]
      expect(list).toHaveLength(sessions.length + 1)
      expect(list.every(isStoredSession)).toBe(true)
      const [rescued, ...rest] = list
      expect(rescued?.routineId).toBe(routine.id)
      expect(rescued?.items).toHaveLength(2)
      expect(rescued?.finishedAt).toBe(new Date(START + 120_000).toISOString())
      expect(rescued?.durationSeconds).toBe(90)
      expect(rest.map((session) => session.id)).toEqual(sessions.map((session) => session.id))

      // A second run finds nothing: no second copy.
      expect(upgradeStoredData()).toBe('nothing')
    })

    it('makes the history even when there was none', () => {
      writeJson('active-workout', running(1))
      expect(upgradeStoredData()).toBe('done')
      expect(stored('sessions')).toHaveLength(1)
      expect(readRaw('active-workout')).toBeNull()
    })

    it('is not added twice when its id is already there', () => {
      writeJson('active-workout', running(1))
      upgradeStoredData()
      const first = readRaw('sessions')

      writeJson('active-workout', running(1))
      expect(upgradeStoredData()).toBe('done')
      expect(readRaw('active-workout')).toBeNull()
      expect(readRaw('sessions')).toBe(first)
    })

    it('is just removed when it was not started or has no set done', () => {
      writeJson('sessions', sessions)
      writeJson('active-workout', createActiveWorkout(routine))
      expect(upgradeStoredData()).toBe('done')
      expect(readRaw('active-workout')).toBeNull()
      expect(stored('sessions')).toHaveLength(sessions.length)

      writeJson('active-workout', running(0))
      expect(upgradeStoredData()).toBe('done')
      expect(readRaw('active-workout')).toBeNull()
    })

    it('stays when the history cannot take it', () => {
      window.localStorage.setItem('gimlagun:sessions', '{not json')
      const workout = running(2)
      writeJson('active-workout', workout)
      writeJson('routines', routines)

      expect(upgradeStoredData()).toBe('done')
      expect(JSON.parse(readRaw('active-workout') ?? 'null')).toEqual(
        JSON.parse(JSON.stringify(workout)),
      )
      expect(readRaw('sessions')).toBe('{not json')
    })

    it('leaves a value it cannot read alone', () => {
      window.localStorage.setItem('gimlagun:active-workout', '{"routine":3}')
      expect(upgradeStoredData()).toBe('nothing')
      expect(readRaw('active-workout')).toBe('{"routine":3}')
    })
  })

  describe('sync', () => {
    function connect(dirty = false) {
      const data = { ...emptyData(), routines, sessions } as unknown as SyncData
      const state = {
        connected: true as const,
        sessionId: 'session',
        meta: touchMeta(emptyMeta(), data, START),
        remote: { id: 'file', md5: 'abc' },
        dirty,
        lastSyncedAt: '2025-03-01T00:00:00.000Z',
      }
      saveSyncState(state)
      return state
    }

    it('upgrades the hashes, keeps the times and the cloud file, and asks for one upload', () => {
      storeOld()
      const before = connect()

      expect(upgradeStoredData()).toBe('done')
      const state = loadSyncState()
      expect(state?.dirty).toBe(true)
      expect(state?.remote).toEqual(before.remote)
      expect(state?.sessionId).toBe('session')
      expect(state?.lastSyncedAt).toBe(before.lastSyncedAt)
      for (const [id, entry] of Object.entries(before.meta.routines)) {
        expect(state?.meta.routines[id]?.t).toBe(entry.t)
        expect(state?.meta.routines[id]?.h).not.toBe(entry.h)
      }

      // The converted data is not an edit of the user.
      const data = {
        ...emptyData(),
        routines: stored('routines'),
        sessions: stored('sessions'),
      } as unknown as SyncData
      expect(touchMeta(state?.meta ?? emptyMeta(), data, START + 1e9)).toBe(state?.meta)

      // Nothing is left to do the second time.
      const after = readAllRaw()
      expect(upgradeStoredData()).toBe('nothing')
      expect(readAllRaw()).toEqual(after)
    })

    it('leaves the sync state alone when sync is off', () => {
      storeOld()
      expect(upgradeStoredData()).toBe('done')
      expect(readRaw('sync')).toBeNull()
    })

    it('keeps an edit that was not recorded yet as an edit', () => {
      const edited = routines.map((routine, index) =>
        index === 0
          ? { ...routine, name: 'Edited', updatedAt: '2025-04-01T00:00:00.000Z' }
          : routine,
      )
      writeJson('routines', edited)
      writeJson('sessions', sessions)
      const before = connect()

      expect(upgradeStoredData()).toBe('done')
      const state = loadSyncState()
      const id = (routines[0] as { id: string }).id
      expect(state?.meta.routines[id]).toEqual(before.meta.routines[id])

      const data = {
        ...emptyData(),
        routines: stored('routines'),
        sessions: stored('sessions'),
      } as unknown as SyncData
      const touched = touchMeta(state?.meta ?? emptyMeta(), data, START + 1e9)
      expect(touched.routines[id]?.t).toBeGreaterThan(before.meta.routines[id]?.t ?? 0)
    })

    it('keeps deleted items deleted', () => {
      storeOld()
      const before = connect()
      const goneId = (routines[4] as { id: string }).id
      writeJson('routines', routines.slice(0, 4))
      const data = {
        ...emptyData(),
        routines: routines.slice(0, 4),
        sessions,
      } as unknown as SyncData
      saveSyncState({ ...before, meta: touchMeta(before.meta, data, START + 5000) })

      upgradeStoredData()
      expect(loadSyncState()?.meta.routines[goneId]?.d).toBe(true)
    })
  })
})
