import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BACKUP_VERSION,
  applyBackup,
  canShareBackup,
  createBackup,
  deleteAllData,
  parseBackup,
  shareBackup,
  storeBackup,
  type Backup,
} from './backup'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { loadBackupStatus } from './backupStatus'
import { finishedOn, libraryAsSaved } from './upgrade/fixtures'
import { loadSyncState, saveSyncState } from './syncState'
import { emptyMeta } from './syncMerge'
import { loadLoggedResults, saveLoggedResults, type LoggedResult } from './loggedResults'
import { loadPlans, savePlans, type TrainingPlan } from './plans'
import { clearProfile, loadProfile, updateProfile } from './profile'
import {
  loadRoutines,
  loadSessions,
  saveRoutines,
  saveSessions,
  customExerciseRef,
  type Routine,
  type WorkoutSession,
} from './routines'

afterEach(() => {
  window.localStorage.clear()
})

const custom = (
  id: string,
  name: string,
  metric: 'reps' | 'distance',
  value: number,
  kg: number | null = null,
) =>
  createExercise({
    id,
    ref: customExerciseRef(name),
    targets: [createTarget({ metric, value, weightKg: kg })],
  })

const routine: Routine = {
  id: 'routine-1',
  name: 'Push day',
  description: '',
  blocks: [
    createBlock(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 90 },
      { id: 'block-1', exercises: [custom('exercise-1', 'Bench press', 'reps', 10, 40)] },
    ),
    createBlock(
      { kind: 'every', rounds: 3, seconds: 90, per: 'round', restBetweenRounds: 0 },
      { id: 'block-2', exercises: [custom('exercise-2', 'Kettlebell swing', 'reps', 15, 16)] },
    ),
    createBlock(
      { kind: 'amrap', seconds: 600 },
      { id: 'block-3', exercises: [custom('exercise-3', 'Burpee', 'reps', 10)] },
    ),
    createBlock(
      { kind: 'untilDone', rounds: 4, restBetweenExercises: 0, restBetweenRounds: 60 },
      { id: 'block-4', exercises: [custom('exercise-4', '400 m repeats', 'distance', 400)] },
    ),
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const plan: TrainingPlan = {
  id: 'plan-1',
  name: 'Upper / Lower',
  description: '',
  routineIds: ['routine-1'],
  timesPerWeek: 4,
  currentSince: '2026-01-01T00:00:00.000Z',
  generator: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const planSession: WorkoutSession = {
  id: 'session-1',
  routineId: 'routine-1',
  routineName: 'Push day',
  startedAt: '2026-01-05T18:00:00.000Z',
  finishedAt: '2026-01-05T18:42:00.000Z',
  durationSeconds: 2520,
  prescription: [],
  items: [],
  notes: '',
}

const loggedResult: LoggedResult = {
  id: 'result-1',
  exerciseName: 'Bench press',
  catalogId: 'bench-press',
  metric: 'reps',
  sets: [
    { value: 10, weightKg: 40 },
    { value: 8, weightKg: 45 },
  ],
  performedAt: '2026-01-06T10:00:00.000Z',
  createdAt: '2026-01-06T10:05:00.000Z',
}

describe('backup', () => {
  it('exports the current routines and sessions', () => {
    saveRoutines([routine])
    saveSessions([])

    const backup = createBackup()

    expect(backup.app).toBe('gimlagun')
    expect(backup.routines).toEqual([routine])
    expect(backup.sessions).toEqual([])
  })

  it('round-trips through parseBackup', () => {
    saveRoutines([routine])
    const parsed = parseBackup(JSON.stringify(createBackup()))

    expect(parsed?.routines).toHaveLength(1)
    expect(parsed?.routines[0]?.name).toBe('Push day')
  })

  it('refuses a backup with a date that cannot be read or does not exist', () => {
    saveRoutines([routine])
    savePlans([plan])
    const backup = createBackup()
    const refused = (edit: (copy: Backup) => void) => {
      const copy = structuredClone(backup)
      edit(copy)
      return parseBackup(JSON.stringify(copy))
    }

    expect(parseBackup(JSON.stringify(backup))).not.toBeNull()
    expect(refused((copy) => void (copy.routines[0]!.createdAt = 'yesterday'))).toBeNull()
    expect(
      refused((copy) => void copy.sessions.push({ ...planSession, finishedAt: 'yesterday' })),
    ).toBeNull()
    expect(
      refused((copy) => void copy.loggedResults.push({ ...loggedResult, performedAt: 'x' })),
    ).toBeNull()
    expect(parseBackup(JSON.stringify({ ...backup, exportedAt: 'soon' }))?.exportedAt).not.toBe(
      'soon',
    )
  })

  it('exports and restores plans', () => {
    savePlans([plan])

    const backup = createBackup()
    expect(backup.plans).toEqual([plan])

    savePlans([])
    const parsed = parseBackup(JSON.stringify(backup))
    if (!parsed) {
      throw new Error('Expected a valid parsed backup')
    }

    applyBackup(parsed)
    expect(loadPlans()).toEqual([plan])
  })

  it('restores everything but the plans of a backup from when they had weekdays', () => {
    const oldPlan = {
      id: 'plan-0',
      name: 'Old',
      description: '',
      startDate: '2026-01-05',
      days: [{ weekday: 1, routineId: 'routine-1' }],
      status: 'active',
      generator: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const slot = { planId: 'plan-0', planName: 'Old', weekIndex: 1, weekday: 1 }
    const parsed = parseBackup(
      JSON.stringify({
        ...createBackup(),
        routines: [routine],
        sessions: [{ ...planSession, plan: slot }],
        plans: [oldPlan, plan],
      }),
    )
    if (!parsed) {
      throw new Error('Expected a valid parsed backup')
    }

    applyBackup(parsed)
    expect(loadRoutines()).toEqual([routine])
    expect(loadSessions()).toMatchObject([planSession])
    expect(loadPlans()).toEqual([plan])
  })

  it('round-trips the block times of a session', () => {
    const timedSession = { ...planSession, blockTimes: { 'block-1': [754, 760] } }
    saveSessions([timedSession, { ...planSession, id: 'session-2' }])

    const parsed = parseBackup(JSON.stringify(createBackup()))

    expect(parsed?.sessions[0]?.blockTimes).toEqual({ 'block-1': [754, 760] })
    expect(parsed?.sessions[1]?.blockTimes).toBeUndefined()
    expect(
      parseBackup(
        JSON.stringify({
          ...createBackup(),
          sessions: [{ ...timedSession, blockTimes: { a: [-1] } }],
        }),
      ),
    ).toBeNull()
  })

  it('exports and restores logged results', () => {
    saveLoggedResults([loggedResult])

    const parsed = parseBackup(JSON.stringify(createBackup()))
    expect(parsed?.loggedResults).toEqual([loggedResult])

    saveLoggedResults([])
    if (!parsed) {
      throw new Error('Expected a valid parsed backup')
    }

    applyBackup(parsed)
    expect(loadLoggedResults()).toEqual([loggedResult])
  })

  it('rejects logged results with invalid sets', () => {
    const backup = createBackup()

    expect(
      parseBackup(
        JSON.stringify({
          ...backup,
          loggedResults: [{ ...loggedResult, sets: [{ value: 'ten', weightKg: null }] }],
        }),
      ),
    ).toBeNull()
  })

  it('rejects files that are not valid Gimlagun backups', () => {
    expect(parseBackup('not json')).toBeNull()
    expect(parseBackup(JSON.stringify({ app: 'other', routines: [], sessions: [] }))).toBeNull()
    expect(
      parseBackup(JSON.stringify({ app: 'gimlagun', routines: [{ nope: true }], sessions: [] })),
    ).toBeNull()
  })

  it('rejects a block without its format', () => {
    const json = JSON.parse(JSON.stringify(routine)) as {
      blocks: Array<Record<string, unknown>>
    }
    delete json.blocks[0]?.format

    const backup = { ...createBackup(), routines: [json] }
    expect(parseBackup(JSON.stringify(backup))).toBeNull()
  })

  it('applies a backup over the current data', () => {
    const backup: Backup = {
      app: 'gimlagun',
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      routines: [routine],
      sessions: [],
      plans: [],
      loggedResults: [],
    }

    saveRoutines([])
    applyBackup(backup)

    expect(loadRoutines()).toEqual([routine])
    expect(loadSessions()).toEqual([])
  })

  it('deletes all stored data', () => {
    saveRoutines([routine])
    saveSessions([])
    savePlans([plan])
    saveLoggedResults([loggedResult])

    deleteAllData()

    expect(loadRoutines()).toEqual([])
    expect(loadSessions()).toEqual([])
    expect(loadPlans()).toEqual([])
    expect(loadLoggedResults()).toEqual([])
    expect(window.localStorage.getItem('gimlagun:routines')).toBeNull()
    expect(window.localStorage.getItem('gimlagun:plans')).toBeNull()
    expect(window.localStorage.getItem('gimlagun:loggedResults')).toBeNull()
  })
})

describe('a backup from before the new blocks', () => {
  const routines = libraryAsSaved().slice(0, 6)
  const sessions = routines.slice(0, 3).map((saved) => finishedOn(saved))
  const old = (version: number) => ({
    app: 'gimlagun',
    version,
    exportedAt: '2026-01-01T00:00:00.000Z',
    routines,
    sessions,
    plans: [],
    loggedResults: [],
  })

  it('is version 7 now', () => {
    expect(createBackup().version).toBe(7)
    expect(BACKUP_VERSION).toBe(7)
  })

  it('is read through the conversion, losing nothing', () => {
    const parsed = parseBackup(JSON.stringify(old(6)))

    expect(parsed?.version).toBe(7)
    expect(parsed?.routines.map((saved) => saved.id)).toEqual(routines.map((saved) => saved.id))
    expect(parsed?.routines.map((saved) => saved.blocks.map((block) => block.id))).toEqual(
      routines.map((saved) => saved.blocks.map((block) => block.id)),
    )
    expect(parsed?.sessions.map((session) => session.items.length)).toEqual(
      sessions.map((session) => session.items.length),
    )
  })

  it('is restored as blocks of the new model', () => {
    const parsed = parseBackup(JSON.stringify(old(6)))
    if (!parsed) {
      throw new Error('not read')
    }

    expect(applyBackup(parsed)).toBe(true)
    expect(loadRoutines().every((saved) => saved.blocks.every((block) => 'format' in block))).toBe(
      true,
    )
    expect(loadSessions()).toHaveLength(sessions.length)
  })

  it('still refuses a file with a record nothing can read', () => {
    expect(
      parseBackup(JSON.stringify({ ...old(6), routines: [...routines, { nope: true }] })),
    ).toBeNull()
  })
})

describe('a backup that does not fit', () => {
  it('leaves the stored data as it was', () => {
    window.localStorage.setItem('gimlagun:routines', '[]')
    window.localStorage.setItem('gimlagun:plans', '["kept"]')
    const backup = createBackup()
    const setItem = window.localStorage.setItem.bind(window.localStorage)
    const spy = vi.spyOn(window.localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'gimlagun:plans' && value === '[]') {
        throw new DOMException('full', 'QuotaExceededError')
      }
      setItem(key, value)
    })

    try {
      expect(applyBackup({ ...backup, plans: [] })).toBe(false)
    } finally {
      spy.mockRestore()
    }

    expect(window.localStorage.getItem('gimlagun:plans')).toBe('["kept"]')
    expect(window.localStorage.getItem('gimlagun:sessions')).toBeNull()
  })
})

describe('storeBackup', () => {
  it('stores the data but leaves the workout in progress alone', () => {
    window.localStorage.setItem('gimlagun:activeWorkout', '"running"')

    expect(storeBackup({ ...createBackup(), routines: [routine] })).toBe(true)
    expect(loadRoutines()).toEqual([routine])
    expect(window.localStorage.getItem('gimlagun:activeWorkout')).toBe('"running"')
  })
})

describe('deleteAllData and sync', () => {
  it('forgets the sync state', () => {
    saveSyncState({
      connected: true,
      sessionId: 'session-1',
      meta: emptyMeta(),
      remote: null,
      dirty: false,
      lastSyncedAt: null,
    })

    deleteAllData()

    expect(loadSyncState()).toBeNull()
  })
})

describe('sharing a backup', () => {
  const setShare = (share: unknown, canShare: unknown) => {
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true })
  }

  afterEach(() => {
    setShare(undefined, undefined)
  })

  it('shares a JSON file and records the backup', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    setShare(share, () => true)

    expect(canShareBackup()).toBe(true)
    expect(await shareBackup(createBackup())).toBe('shared')

    const files = (share.mock.calls[0]?.[0] as { files: File[] }).files
    expect(files[0]?.type).toBe('application/json')
    expect(files[0]?.name).toMatch(/^gimlagun-backup-.*\.json$/)
    expect(loadBackupStatus().lastBackupAt).not.toBeNull()
  })

  it('falls back to a text file when JSON is refused', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    setShare(share, ({ files }: { files: File[] }) => files[0]?.type === 'text/plain')

    expect(await shareBackup(createBackup())).toBe('shared')
    const file = (share.mock.calls[0]?.[0] as { files: File[] }).files[0]
    expect(file?.name).toMatch(/\.json\.txt$/)
  })

  it('reports a dismissed sheet as cancelled and a refusal as failed, recording nothing', async () => {
    setShare(vi.fn().mockRejectedValue(new DOMException('no', 'AbortError')), () => true)
    expect(await shareBackup(createBackup())).toBe('cancelled')

    setShare(vi.fn().mockRejectedValue(new Error('boom')), () => true)
    expect(await shareBackup(createBackup())).toBe('failed')

    setShare(vi.fn(), () => false)
    expect(canShareBackup()).toBe(false)
    expect(await shareBackup(createBackup())).toBe('failed')
    expect(loadBackupStatus().lastBackupAt).toBeNull()
  })
})

describe('the profile in a backup', () => {
  const raw = () => JSON.parse(JSON.stringify(createBackup())) as Record<string, unknown>

  it('round-trips', () => {
    updateProfile({ experience: 'advanced', easeOn: ['jumping'] })
    const stored = loadProfile()
    const backup = parseBackup(JSON.stringify(createBackup()))
    clearProfile()

    expect(backup && storeBackup(backup)).toBe(true)
    expect(loadProfile()).toEqual(stored)
  })

  it('is left alone by an older backup and removed by a null one', () => {
    const older = raw()
    delete older.profile
    updateProfile({ experience: 'advanced' })

    const read = parseBackup(JSON.stringify(older))
    expect(read?.profile).toBeUndefined()
    expect(read && storeBackup(read)).toBe(true)
    expect(loadProfile()?.experience).toBe('advanced')

    const empty = parseBackup(JSON.stringify({ ...older, profile: null }))
    expect(empty && storeBackup(empty)).toBe(true)
    expect(loadProfile()).toBeNull()
  })
})
