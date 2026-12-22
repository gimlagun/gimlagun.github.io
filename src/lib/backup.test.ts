import { afterEach, describe, expect, it } from 'vitest'
import { applyBackup, createBackup, deleteAllData, parseBackup, type Backup } from './backup'
import { loadRoutines, loadSessions, saveRoutines, saveSessions, type Routine } from './routines'

afterEach(() => {
  window.localStorage.clear()
})

const routine: Routine = {
  id: 'routine-1',
  name: 'Push day',
  description: '',
  blocks: [
    {
      id: 'block-1',
      kind: 'sets',
      exercise: {
        id: 'exercise-1',
        name: 'Bench press',
        description: '',
        catalogId: null,
        target: { metric: 'reps', value: 10, weightKg: 40 },
      },
      sets: 2,
      restSeconds: 90,
    },
    {
      id: 'block-2',
      kind: 'circuit',
      exercises: [
        {
          id: 'exercise-2',
          name: 'Kettlebell swing',
          description: '',
          catalogId: null,
          target: { metric: 'reps', value: 15, weightKg: 16 },
        },
      ],
      rounds: 3,
      restBetweenExercisesSeconds: 0,
      restBetweenRoundsSeconds: 60,
      roundDurationSeconds: null,
    },
    {
      id: 'block-3',
      kind: 'amrap',
      exercises: [
        {
          id: 'exercise-3',
          name: 'Burpee',
          description: '',
          catalogId: null,
          target: { metric: 'reps', value: 10, weightKg: null },
        },
      ],
      durationSeconds: 600,
    },
    {
      id: 'block-4',
      kind: 'interval',
      name: '400 m repeats',
      rounds: 4,
      work: { metric: 'distance', value: 400 },
      restSeconds: 60,
    },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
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

  it('rejects files that are not valid Gimlagun backups', () => {
    expect(parseBackup('not json')).toBeNull()
    expect(parseBackup(JSON.stringify({ app: 'other', routines: [], sessions: [] }))).toBeNull()
    expect(
      parseBackup(JSON.stringify({ app: 'gimlagun', routines: [{ nope: true }], sessions: [] })),
    ).toBeNull()
  })

  it('applies a backup over the current data', () => {
    const backup: Backup = {
      app: 'gimlagun',
      version: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      routines: [routine],
      sessions: [],
    }

    saveRoutines([])
    applyBackup(backup)

    expect(loadRoutines()).toEqual([routine])
    expect(loadSessions()).toEqual([])
  })

  it('deletes all stored data', () => {
    saveRoutines([routine])
    saveSessions([])

    deleteAllData()

    expect(loadRoutines()).toEqual([])
    expect(loadSessions()).toEqual([])
    expect(window.localStorage.getItem('gimlagun:routines')).toBeNull()
  })
})
