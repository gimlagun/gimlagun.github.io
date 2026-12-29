// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  emptyData,
  emptyMeta,
  hashOf,
  mergeSync,
  sameMeta,
  touchMeta,
  type SyncData,
  type SyncMeta,
  type SyncSnapshot,
} from '../syncMerge'
import { finishedOn, libraryAsSaved } from './fixtures'
import { upgradeMeta } from './upgradeMeta'
import { convertedItems } from './upgradeMeta'
import { upgradeList, upgradeRoutine, upgradeSession } from './upgradeRecords'

const parsed = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const oldRoutines = libraryAsSaved().slice(0, 4)
const oldSessions = oldRoutines.slice(0, 3).map((routine) => finishedOn(routine))

const T0 = Date.UTC(2025, 3, 1)
const T1 = Date.UTC(2025, 3, 2)
const T2 = Date.UTC(2025, 3, 3)

type Device = { routines: unknown[]; sessions: unknown[]; meta: SyncMeta }

const dataOf = (device: Device): SyncData =>
  ({ ...emptyData(), routines: device.routines, sessions: device.sessions }) as unknown as SyncData

/** A device that synced the old data once, at T0. */
function oldDevice(): Device {
  const device = { routines: parsed(oldRoutines), sessions: parsed(oldSessions) }
  return { ...device, meta: touchMeta(emptyMeta(), dataOf({ ...device, meta: emptyMeta() }), T0) }
}

/** What `upgradeStoredData` does to a device, in memory. */
function upgrade(device: Device): Device {
  const routines = upgradeList(device.routines, upgradeRoutine)
  const sessions = upgradeList(device.sessions, upgradeSession)
  return {
    routines: routines.merged,
    sessions: sessions.merged,
    meta: upgradeMeta(device.meta, {
      routines: convertedItems(device.routines, routines.merged),
      sessions: convertedItems(device.sessions, sessions.merged),
    }),
  }
}

const snapshot = (device: Device): SyncSnapshot => ({ data: dataOf(device), meta: device.meta })

function edit(device: Device, name: string, updatedAt: string): Device {
  const [first, ...rest] = device.routines as Record<string, unknown>[]
  return { ...device, routines: [{ ...first, name, updatedAt }, ...rest] }
}

const merged = (a: Device, b: Device) => {
  const result = mergeSync(snapshot(a), snapshot(b), { keepLocal: false })
  const back = mergeSync(snapshot(b), snapshot(a), { keepLocal: false })
  return { result, back }
}

describe('upgradeMeta', () => {
  it('takes the new hash and keeps the change time', () => {
    const device = oldDevice()
    const upgraded = upgrade(device)

    for (const routine of upgraded.routines as { id: string }[]) {
      const before = device.meta.routines[routine.id]
      expect(upgraded.meta.routines[routine.id]).toEqual({ h: hashOf(routine), t: before?.t })
      expect(upgraded.meta.routines[routine.id]?.h).not.toBe(before?.h)
    }
    for (const session of upgraded.sessions as { id: string }[]) {
      expect(upgraded.meta.sessions[session.id]?.t).toBe(device.meta.sessions[session.id]?.t)
    }
  })

  it('returns the same object when nothing was converted', () => {
    const upgraded = upgrade(oldDevice())
    expect(upgrade(upgraded).meta).toBe(upgraded.meta)
    expect(upgradeMeta(upgraded.meta, {})).toBe(upgraded.meta)
  })

  it('does not look like an edit afterwards', () => {
    const upgraded = upgrade(oldDevice())
    expect(touchMeta(upgraded.meta, dataOf(upgraded), T2)).toBe(upgraded.meta)
  })

  it('(a) leaves two devices that upgrade on their own with the same meta and nothing to merge', () => {
    const a = upgrade(oldDevice())
    const b = upgrade(oldDevice())

    expect(sameMeta(a.meta, b.meta)).toBe(true)
    const { result, back } = merged(a, b)
    expect(sameMeta(result.meta, a.meta)).toBe(true)
    expect(sameMeta(back.meta, a.meta)).toBe(true)
    expect(hashOf(result.data)).toBe(hashOf(dataOf(a)))
    expect(hashOf(back.data)).toBe(hashOf(dataOf(a)))
  })

  it('(b) lets a later edit on the other device win, on both', () => {
    const a = upgrade(oldDevice())

    // B edited and recorded it before it upgraded.
    const edited = edit(oldDevice(), 'Edited on B', new Date(T1).toISOString())
    const recorded = { ...edited, meta: touchMeta(edited.meta, dataOf(edited), T1) }
    const b = upgrade(recorded)

    const { result, back } = merged(a, b)
    for (const outcome of [result, back]) {
      const routine = outcome.data.routines.find(
        (item) => item.id === (b.routines[0] as { id: string }).id,
      )
      expect(routine?.name).toBe('Edited on B')
      expect(sameMeta(outcome.meta, b.meta)).toBe(true)
    }
  })

  it('(b) also when B edits after it upgraded', () => {
    const a = upgrade(oldDevice())
    const upgradedB = upgrade(oldDevice())
    const edited = edit(upgradedB, 'Edited after', new Date(T1).toISOString())
    const b = { ...edited, meta: touchMeta(edited.meta, dataOf(edited), T1) }

    const { result, back } = merged(a, b)
    for (const outcome of [result, back]) {
      expect(outcome.data.routines.map((item) => item.name)).toContain('Edited after')
      expect(sameMeta(outcome.meta, b.meta)).toBe(true)
    }
  })

  it('(c) still sees an edit that was not recorded before the upgrade', () => {
    const edited = edit(oldDevice(), 'Not recorded', new Date(T1).toISOString())
    const upgraded = upgrade(edited)
    const id = (upgraded.routines[0] as { id: string }).id

    // The entry was left alone: the next sync sees the edit.
    expect(upgraded.meta.routines[id]).toBe(edited.meta.routines[id])
    const touched = touchMeta(upgraded.meta, dataOf(upgraded), T2)
    expect(touched).not.toBe(upgraded.meta)
    expect(touched.routines[id]?.t).toBeGreaterThan(upgraded.meta.routines[id]?.t ?? 0)
    expect(touched.routines[id]?.h).toBe(hashOf(upgraded.routines[0]))

    // The others are not edits.
    for (const other of upgraded.routines.slice(1) as { id: string }[]) {
      expect(touched.routines[other.id]).toBe(upgraded.meta.routines[other.id])
    }

    const a = upgrade(oldDevice())
    const b = { ...upgraded, meta: touched }
    const { result, back } = merged(a, b)
    for (const outcome of [result, back]) {
      expect(outcome.data.routines.map((item) => item.name)).toContain('Not recorded')
    }
  })

  it('(d) keeps deleted items deleted', () => {
    const start = oldDevice()
    const goneRoutine = (start.routines[0] as { id: string }).id
    const goneSession = (start.sessions[0] as { id: string }).id

    // A deleted them and recorded it.
    const deleted = {
      ...start,
      routines: start.routines.slice(1),
      sessions: start.sessions.slice(1),
    }
    const a = upgrade({ ...deleted, meta: touchMeta(start.meta, dataOf(deleted), T1) })
    const b = upgrade(oldDevice())

    expect(a.meta.routines[goneRoutine]?.d).toBe(true)
    expect(a.meta.sessions[goneSession]?.d).toBe(true)

    const { result, back } = merged(a, b)
    for (const outcome of [result, back]) {
      expect(outcome.data.routines.some((item) => item.id === goneRoutine)).toBe(false)
      expect(outcome.data.sessions.some((item) => item.id === goneSession)).toBe(false)
      expect(outcome.meta.routines[goneRoutine]?.d).toBe(true)
      expect(outcome.meta.sessions[goneSession]?.d).toBe(true)
    }
  })

  it('leaves a tombstone alone even when the item comes back as given', () => {
    const device = oldDevice()
    const id = (device.routines[0] as { id: string }).id
    const tombstone = { h: 'x', t: T1, d: true as const }
    const meta = { ...device.meta, routines: { ...device.meta.routines, [id]: tombstone } }
    const after = upgradeRoutine(device.routines[0])

    const result = upgradeMeta(meta, { routines: [{ id, before: device.routines[0], after }] })
    expect(result).toBe(meta)
  })
})
