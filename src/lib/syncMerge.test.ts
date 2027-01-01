import { describe, expect, it } from 'vitest'
import {
  emptyData,
  emptyMeta,
  findProtectedIds,
  hashOf,
  mergeSync,
  readSyncMeta,
  sameMeta,
  touchMeta,
  type SyncData,
  type SyncMeta,
  type SyncSnapshot,
} from './syncMerge'
import type { Routine } from './routines'

function routine(id: string, name: string, updatedAt = '2025-01-01T00:00:00.000Z'): Routine {
  return {
    id,
    name,
    description: '',
    blocks: [],
    libraryRoutineId: null,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt,
  }
}

function dataWith(routines: Routine[], favorites: string[] = []): SyncData {
  return { ...emptyData(), routines, favorites }
}

function snapshot(data: SyncData, meta: SyncMeta = emptyMeta(), now = 1000): SyncSnapshot {
  return { data, meta: touchMeta(meta, data, now) }
}

const T = Date.parse('2026-01-01')
const keep = { keepLocal: false }
const names = (data: SyncData) => data.routines.map((item) => item.name)

describe('hashOf', () => {
  it('is stable and tells different values apart', () => {
    expect(hashOf({ a: 1 })).toBe(hashOf({ a: 1 }))
    expect(hashOf({ a: 1 })).not.toBe(hashOf({ a: 2 }))
  })
})

describe('touchMeta', () => {
  it('records a new item with its own date, and keeps entries when nothing changed', () => {
    const data = dataWith([routine('r1', 'A', '2025-03-01T00:00:00.000Z')])
    const meta = touchMeta(emptyMeta(), data, 5)

    expect(meta.routines.r1?.t).toBe(Date.parse('2025-03-01T00:00:00.000Z'))
    expect(touchMeta(meta, data, 99)).toBe(meta)
  })

  it('gives an edit a time greater than the previous one, whatever the clock says', () => {
    const before = touchMeta(emptyMeta(), dataWith([routine('r1', 'A')]), 0)
    const previous = before.routines.r1?.t ?? 0
    const after = touchMeta(before, dataWith([routine('r1', 'B')]), previous - 5000)

    expect(after.routines.r1?.t).toBe(previous + 1)
  })

  it('uses updatedAt for an edited routine when it is later, otherwise now', () => {
    const before = touchMeta(emptyMeta(), dataWith([routine('r1', 'A')]), 0)
    const later = '2026-01-01T00:00:00.000Z'

    expect(touchMeta(before, dataWith([routine('r1', 'B', later)]), 5).routines.r1?.t).toBe(
      Date.parse(later),
    )
    expect(touchMeta(before, dataWith([routine('r1', 'B')]), 1e13).routines.r1?.t).toBe(1e13)
  })

  it('turns a removed id into a tombstone, but drops a protected one', () => {
    const before = touchMeta(emptyMeta(), dataWith([routine('r1', 'A'), routine('r2', 'B')]), 0)
    const gone = touchMeta(before, dataWith([]), 10, { routines: new Set(['r2']) })

    expect(gone.routines.r1).toMatchObject({ d: true })
    expect(gone.routines.r1?.t).toBeGreaterThan(before.routines.r1?.t ?? 0)
    expect(gone.routines.r2).toBeUndefined()
    expect(touchMeta(gone, dataWith([]), 20).routines.r1).toBe(gone.routines.r1)
  })

  it('treats a favorite as an id of its own', () => {
    const meta = touchMeta(emptyMeta(), dataWith([], ['squat']), 0)
    expect(Object.keys(meta.favorites)).toEqual(['squat'])
  })
})

describe('sameMeta', () => {
  it('ignores the order of the entries, but not their content', () => {
    const one = snapshot(dataWith([routine('a', 'A'), routine('b', 'B')])).meta
    const other = snapshot(dataWith([routine('b', 'B'), routine('a', 'A')])).meta
    const edited = snapshot(dataWith([routine('b', 'B2'), routine('a', 'A')])).meta

    expect(sameMeta(one, other)).toBe(true)
    expect(sameMeta(one, edited)).toBe(false)
    expect(sameMeta(one, emptyMeta())).toBe(false)
  })
})

describe('findProtectedIds', () => {
  it('protects only missing live ids found in a quarantined copy of that collection', () => {
    const meta = touchMeta(emptyMeta(), dataWith([routine('r1', 'A'), routine('r2', 'B')]), 0)
    const found = findProtectedIds(meta, dataWith([routine('r2', 'B')]), [
      { key: 'routines', raw: '[{"id":"r1"}]' },
      { key: 'plans', raw: '[{"id":"r2"}]' },
    ])

    expect([...(found.routines ?? [])]).toEqual(['r1'])
    expect(found.plans).toBeUndefined()
  })
})

describe('mergeSync', () => {
  it('lets the later edit win, in both directions', () => {
    const base = snapshot(dataWith([routine('r1', 'A')]))
    const data = dataWith([routine('r1', 'A2')])
    const left = { data, meta: touchMeta(base.meta, data, T + 5000) }

    expect(names(mergeSync(base, left, keep).data)).toEqual(['A2'])
    expect(names(mergeSync(left, base, keep).data)).toEqual(['A2'])
  })

  it('lets a later delete beat an older edit and a later edit beat an older delete', () => {
    const base = snapshot(dataWith([routine('r1', 'A')]))
    const deleted = { data: dataWith([]), meta: touchMeta(base.meta, dataWith([]), T + 5000) }
    const editedLater = {
      data: dataWith([routine('r1', 'B')]),
      meta: touchMeta(base.meta, dataWith([routine('r1', 'B')]), T + 9000),
    }
    const editedEarlier = {
      data: dataWith([routine('r1', 'B')]),
      meta: touchMeta(base.meta, dataWith([routine('r1', 'B')]), T + 2000),
    }

    expect(mergeSync(editedEarlier, deleted, keep).data.routines).toEqual([])
    expect(mergeSync(deleted, editedEarlier, keep).data.routines).toEqual([])
    expect(names(mergeSync(editedLater, deleted, keep).data)).toEqual(['B'])
    expect(names(mergeSync(deleted, editedLater, keep).data)).toEqual(['B'])
  })

  it('keeps a deleted item that Undo brought back, also where the delete had arrived', () => {
    const data = dataWith([routine('r1', 'A')])
    const base = snapshot(data)
    const deleted = { data: dataWith([]), meta: touchMeta(base.meta, dataWith([]), T + 5000) }
    // The same item, unchanged, and even with the clock standing still.
    const undone = { data, meta: touchMeta(deleted.meta, data, T + 5000) }

    for (const other of [base, deleted]) {
      expect(names(mergeSync(undone, other, keep).data)).toEqual(['A'])
      expect(names(mergeSync(other, undone, keep).data)).toEqual(['A'])
    }
  })

  it('breaks a tie on the hash, the same way on both sides', () => {
    const a = {
      data: dataWith([routine('r1', 'A')]),
      meta: { ...emptyMeta(), routines: { r1: { h: 'aaa', t: 5 } } },
    }
    const b = {
      data: dataWith([routine('r1', 'B')]),
      meta: { ...emptyMeta(), routines: { r1: { h: 'bbb', t: 5 } } },
    }

    expect(names(mergeSync(a, b, keep).data)).toEqual(['B'])
    expect(names(mergeSync(b, a, keep).data)).toEqual(['B'])
  })

  it('never deletes an item the other side only does not know', () => {
    const local = snapshot(dataWith([routine('r1', 'A')]))
    const merged = mergeSync(local, snapshot(dataWith([])), keep)

    expect(names(merged.data)).toEqual(['A'])
  })

  it('keeps local items against remote tombstones on the first sync, and bumps their time', () => {
    const local = snapshot(dataWith([routine('r1', 'A')]))
    const tombstone = {
      data: dataWith([]),
      meta: { ...emptyMeta(), routines: { r1: { h: 'x', t: 1e13, d: true as const } } },
    }

    const merged = mergeSync(local, tombstone, { keepLocal: true })
    expect(names(merged.data)).toEqual(['A'])
    expect(merged.meta.routines.r1).toEqual({ h: hashOf(local.data.routines[0]), t: 1e13 + 1 })
    expect(mergeSync(local, tombstone, keep).data.routines).toEqual([])
  })

  it('keeps a new star over an older un-star this device never heard of', () => {
    const starred = snapshot(dataWith([], ['squat']), emptyMeta(), 1000)
    const removed = { data: dataWith([]), meta: touchMeta(starred.meta, dataWith([]), 2000) }
    const again = snapshot(dataWith([], ['squat']), emptyMeta(), 3000)

    expect(mergeSync(again, removed, keep).data.favorites).toEqual(['squat'])
  })

  it('unites both sides, local order first, new ones by creation date', () => {
    const local = snapshot(dataWith([routine('b', 'B'), routine('a', 'A')], ['x']))
    const remote = snapshot(dataWith([routine('c', 'C')], ['y']))
    const merged = mergeSync(local, remote, keep)

    expect(names(merged.data)).toEqual(['B', 'A', 'C'])
    expect(merged.data.favorites).toEqual(['x', 'y'])
  })

  it('converges when two devices exchange changes in any order', () => {
    const base = snapshot(dataWith([routine('r1', 'A'), routine('r2', 'B')]))
    const dataA = dataWith([routine('r1', 'A2'), routine('r2', 'B'), routine('r3', 'C')])
    const dataB = dataWith([routine('r2', 'B2')])
    const a = { data: dataA, meta: touchMeta(base.meta, dataA, T + 4000) }
    const b = { data: dataB, meta: touchMeta(base.meta, dataB, T + 6000) }

    const atA = mergeSync(a, mergeSync(b, base, keep), keep)
    const atB = mergeSync(b, mergeSync(a, base, keep), keep)

    expect(names(atA.data).sort()).toEqual(['B2', 'C'])
    expect(names(atB.data).sort()).toEqual(names(atA.data).sort())
    expect(atB.meta).toEqual(atA.meta)
  })

  it('still orders by time when one device clock is behind', () => {
    const base = snapshot(dataWith([routine('r1', 'A')]), emptyMeta(), 1_000_000)
    const first = dataWith([routine('r1', 'B')])
    const afterFirst = { data: first, meta: touchMeta(base.meta, first, 1_000_500) }
    const second = dataWith([routine('r1', 'C')])
    // Second edit on a device whose clock is far behind.
    const afterSecond = { data: second, meta: touchMeta(afterFirst.meta, second, 10) }

    expect(names(mergeSync(afterFirst, afterSecond, keep).data)).toEqual(['C'])
  })

  it('sorts sessions and logged results newest first', () => {
    const result = (id: string, createdAt: string) => ({
      id,
      exerciseName: id,
      catalogId: null,
      metric: 'reps' as const,
      sets: [],
      performedAt: createdAt,
      createdAt,
    })
    const local = snapshot({
      ...emptyData(),
      loggedResults: [result('old', '2025-01-01T00:00:00.000Z')],
    })
    const remote = snapshot({
      ...emptyData(),
      loggedResults: [result('new', '2025-06-01T00:00:00.000Z')],
    })

    expect(mergeSync(local, remote, keep).data.loggedResults.map((item) => item.id)).toEqual([
      'new',
      'old',
    ])
  })
})

describe('readSyncMeta', () => {
  it('accepts a valid meta and rejects malformed ones', () => {
    expect(readSyncMeta(emptyMeta())).toEqual(emptyMeta())
    expect(readSyncMeta({ ...emptyMeta(), routines: { r: { h: 1, t: 1 } } })).toBeNull()
    expect(readSyncMeta({ routines: {} })).toBeNull()
  })
})

describe('the profile', () => {
  const profile = (experience: 'beginner' | 'advanced', updatedAt: string): SyncData => ({
    ...emptyData(),
    profile: [
      {
        experience,
        equipment: null,
        easeOn: null,
        balance: null,
        otherCardio: null,
        sports: null,
        birthYear: null,
        bodyWeightKg: null,
        updatedAt,
      },
    ],
  })
  const older = profile('beginner', '2026-01-01T00:00:00.000Z')
  const newer = profile('advanced', '2026-02-01T00:00:00.000Z')

  it('keeps the newest edit, from either side', () => {
    for (const [local, remote] of [
      [older, newer],
      [newer, older],
    ] as const) {
      const merged = mergeSync(snapshot(local), snapshot(remote), keep)

      expect(merged.data.profile).toEqual(newer.profile)
    }
  })

  it('leaves a tombstone when cleared', () => {
    const before = snapshot(newer)
    const cleared = snapshot(emptyData(), before.meta, T * 2)

    expect(cleared.meta.profile.profile?.d).toBe(true)
    expect(mergeSync(before, cleared, keep).data.profile).toEqual([])
    expect(mergeSync(cleared, before, keep).data.profile).toEqual([])
  })

  it('accepts meta written before the profile was synced', () => {
    const old: Partial<SyncMeta> = emptyMeta()
    delete old.profile

    expect(readSyncMeta(old)).toEqual(emptyMeta())
    expect(readSyncMeta({ ...old, profile: 1 })).toBeNull()
    delete old.routines
    expect(readSyncMeta(old)).toBeNull()
  })
})
