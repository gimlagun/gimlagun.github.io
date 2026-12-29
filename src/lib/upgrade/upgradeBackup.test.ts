// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { emptyData, emptyMeta, readSyncMeta, touchMeta, type SyncData } from '../syncMerge'
import { finishedOn, libraryAsSaved } from './fixtures'
import { isRoutine as isStoredRoutine, isWorkoutSession as isStoredSession } from '../validators'
import { upgradeBackupValue, UPGRADED_BACKUP_VERSION } from './upgradeBackup'

const parsed = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const routines = libraryAsSaved()
const sessions = routines.map((routine) => finishedOn(routine))

const plan = { id: 'plan', name: 'Plan', days: [], status: 'active' }
const result = { id: 'r', exerciseName: 'Squat', sets: [] }

function version6(): Record<string, unknown> {
  return parsed({
    app: 'gimlagun',
    version: 6,
    exportedAt: '2025-03-01T00:00:00.000Z',
    routines,
    sessions,
    plans: [plan],
    loggedResults: [result],
    favorites: ['a', 'b'],
    profile: null,
  })
}

describe('upgradeBackupValue', () => {
  it('converts routines and sessions of a version 6 backup, whatever they hold', () => {
    const backup = version6()
    const upgraded = upgradeBackupValue(backup) as Record<string, unknown[]> & {
      routines: unknown[]
      sessions: unknown[]
    }

    expect(upgraded.version).toBe(UPGRADED_BACKUP_VERSION)
    expect(UPGRADED_BACKUP_VERSION).toBe(7)
    expect(upgraded.routines).toHaveLength(routines.length)
    expect(upgraded.sessions).toHaveLength(sessions.length)
    expect(upgraded.routines.every(isStoredRoutine)).toBe(true)
    expect(upgraded.sessions.every(isStoredSession)).toBe(true)

    // Everything else is as it was, in the same order.
    expect(Object.keys(upgraded)).toEqual(Object.keys(backup))
    expect(upgraded.plans).toBe(backup.plans)
    expect(upgraded.loggedResults).toBe(backup.loggedResults)
    expect(upgraded.favorites).toBe(backup.favorites)
    expect(upgraded.exportedAt).toBe(backup.exportedAt)
  })

  it('does not change the value it was given', () => {
    const backup = version6()
    const text = JSON.stringify(backup)
    upgradeBackupValue(backup)
    expect(JSON.stringify(backup)).toBe(text)
  })

  it('gives the same JSON twice', () => {
    expect(JSON.stringify(upgradeBackupValue(version6()))).toBe(
      JSON.stringify(upgradeBackupValue(version6())),
    )
  })

  it('returns a backup in the new format as the same object', () => {
    const upgraded = upgradeBackupValue(version6())
    expect(upgradeBackupValue(upgraded)).toBe(upgraded)
  })

  it('converts a backup with no version, or an old one with nothing to convert', () => {
    const bare = version6()
    delete bare.version
    expect((upgradeBackupValue(bare) as { version: number }).version).toBe(7)

    const empty = {
      app: 'gimlagun',
      version: 3,
      routines: [],
      sessions: [],
      plans: [],
      loggedResults: [],
    }
    expect(upgradeBackupValue(empty)).toEqual({ ...empty, version: 7 })
  })

  it('leaves unreadable items as they are', () => {
    const backup = version6()
    const broken = { id: 'broken', blocks: 7 }
    backup.routines = [broken, ...(backup.routines as unknown[])]
    const upgraded = upgradeBackupValue(backup) as Record<string, unknown[]> & {
      routines: unknown[]
      sessions: unknown[]
    }

    expect(upgraded.routines[0]).toBe(broken)
    expect(upgraded.routines.slice(1).every(isStoredRoutine)).toBe(true)
    expect(upgraded.routines.every(isStoredRoutine)).toBe(false)
  })

  it('returns what it does not know as it is', () => {
    for (const value of [null, 'text', 4, [], { app: 'other' }, { app: 'gimlagun', routines: 3 }]) {
      expect(upgradeBackupValue(value)).toBe(value)
    }
  })

  describe('a sync file', () => {
    function syncFile() {
      const backup = version6()
      const data = {
        ...emptyData(),
        routines: backup.routines,
        sessions: backup.sessions,
      } as unknown as SyncData
      const meta = touchMeta(emptyMeta(), data, Date.UTC(2025, 3, 1))
      return { app: 'gimlagun', kind: 'sync', version: 1, meta: parsed(meta), data: backup }
    }

    it('converts the data and the hashes, keeping the change times', () => {
      const file = syncFile()
      const upgraded = upgradeBackupValue(file) as typeof file

      expect(upgraded.kind).toBe('sync')
      expect(upgraded.version).toBe(1)
      expect((upgraded.data as { version: number }).version).toBe(7)

      const meta = readSyncMeta(upgraded.meta)
      const data = upgraded.data as unknown as Record<string, unknown[]>
      const synced = {
        ...emptyData(),
        routines: data.routines,
        sessions: data.sessions,
      } as unknown as SyncData

      expect(meta).not.toBeNull()
      // Nothing is an edit, and every change time is the one it was.
      expect(touchMeta(meta ?? emptyMeta(), synced, Date.UTC(2025, 5, 1))).toBe(meta)
      for (const id of Object.keys(file.meta.routines)) {
        expect(meta?.routines[id]?.t).toBe(file.meta.routines[id]?.t)
        expect(meta?.routines[id]?.h).not.toBe(file.meta.routines[id]?.h)
      }
    })

    it('returns a file in the new format as the same object', () => {
      const upgraded = upgradeBackupValue(syncFile())
      expect(upgradeBackupValue(upgraded)).toBe(upgraded)
    })

    it('two devices upgrade the same file to the same text', () => {
      expect(JSON.stringify(upgradeBackupValue(syncFile()))).toBe(
        JSON.stringify(upgradeBackupValue(syncFile())),
      )
    })
  })
})
