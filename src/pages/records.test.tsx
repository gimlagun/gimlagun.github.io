import { act, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBackup, parseBackup } from '@/lib/backup'
import { backupReminderDue, loadBackupStatus } from '@/lib/backupStatus'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { loadLoggedResults, saveLoggedResults } from '@/lib/loggedResults'
import { exerciseKey } from '@/lib/progression'
import { loadSessions, saveSessions, type WorkoutSession } from '@/lib/routines'
import { ExerciseProgressPage } from './ExerciseProgressPage'
import { HistoryPage } from './HistoryPage'
import { LogPage } from './LogPage'

function renderPage(page: ReactNode) {
  return render(<MemoryRouter>{page}</MemoryRouter>)
}

function session(id: string, finishedAt: string, weightKg = 40): WorkoutSession {
  return {
    id,
    routineId: 'routine-1',
    routineName: `Routine ${id}`,
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 600,
    plan: null,
    notes: '',
    prescription: [],
    items: [
      {
        blockId: 'block-1',
        exerciseName: 'Bench press',
        catalogId: 'bench-press',
        roundIndex: 0,
        setIndex: 0,
        side: null,
        target: { metric: 'reps', value: 10, weightKg, rpe: null },
        actual: { value: 10, weightKg, rpe: null, durationSeconds: null },
        completedAt: finishedAt,
      },
    ],
  }
}

function fillStorage() {
  vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Activity', () => {
  it('deletes a workout and takes it back with Undo', () => {
    saveSessions([session('a', '2026-03-02T10:00:00.000Z')])
    renderPage(<HistoryPage />)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

    fireEvent.click(screen.getByRole('button', { name: /^Delete workout: Routine a/ }))
    expect(confirm).toHaveBeenCalledOnce()

    expect(loadSessions()).toEqual([])
    const undo = screen.getByRole('button', { name: 'Undo' })
    expect(undo).toHaveFocus()

    fireEvent.click(undo)

    expect(loadSessions()).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Routine a' })).toHaveFocus()
  })

  it('keeps the workout when the deletion is not confirmed', () => {
    saveSessions([session('a', '2026-03-02T10:00:00.000Z')])
    renderPage(<HistoryPage />)
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    fireEvent.click(screen.getByRole('button', { name: /^Delete workout: Routine a/ }))

    expect(loadSessions()).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })

  it('stores a note after a pause, not on every keystroke', () => {
    saveSessions([session('a', '2026-03-02T10:00:00.000Z')])
    vi.useFakeTimers()
    renderPage(<HistoryPage />)

    fireEvent.change(screen.getByLabelText('Session note'), { target: { value: 'Easy' } })
    expect(loadSessions()[0]?.notes).toBe('')

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(loadSessions()[0]?.notes).toBe('Easy')
  })

  it('keeps a typed note and says so when it cannot be stored', () => {
    saveSessions([session('a', '2026-03-02T10:00:00.000Z')])
    renderPage(<HistoryPage />)
    fillStorage()

    const note = screen.getByLabelText('Session note')
    fireEvent.change(note, { target: { value: 'Easy' } })
    fireEvent.blur(note)

    expect(note).toHaveValue('Easy')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save')
    expect(screen.getByRole('link', { name: 'Download backup' })).toHaveAttribute('href', '/data')
  })

  it('returns focus to the set after saving a correction', () => {
    saveSessions([session('a', '2026-03-02T10:00:00.000Z')])
    renderPage(<HistoryPage />)

    fireEvent.click(screen.getByRole('button', { name: /Bench press · 10 × 40 kg · Edit set/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('button', { name: /Edit set/ })).toHaveFocus()
  })

  it('groups by month and shows older months on demand', () => {
    saveSessions(
      Array.from({ length: 40 }, (_, index) =>
        session(
          String(index),
          `2025-${String(12 - Math.floor(index / 10)).padStart(2, '0')}-${String(20 - (index % 10)).padStart(2, '0')}T12:00:00.000Z`,
        ),
      ),
    )
    renderPage(<HistoryPage />)

    expect(screen.getAllByRole('article')).toHaveLength(30)
    fireEvent.click(screen.getByRole('button', { name: 'Show older' }))
    expect(screen.getAllByRole('article')).toHaveLength(40)
    expect(screen.getByRole('heading', { name: 'September 2025' })).toBeInTheDocument()
  })

  it('opens at the workout of the address, however old', () => {
    saveSessions(
      Array.from({ length: 40 }, (_, index) =>
        session(
          String(index),
          `2025-${String(12 - Math.floor(index / 10)).padStart(2, '0')}-${String(20 - (index % 10)).padStart(2, '0')}T12:00:00.000Z`,
        ),
      ),
    )
    render(
      <MemoryRouter initialEntries={['/history#session-39']}>
        <HistoryPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Routine 39' })).toHaveFocus()
  })

  it('leads from an exercise to its progress', () => {
    saveSessions([session('a', '2026-03-02T10:00:00.000Z')])
    renderPage(<HistoryPage />)

    expect(screen.getByRole('link', { name: 'Bench press' })).toHaveAttribute(
      'href',
      '/progress/bench-press',
    )
  })

  it('lists results logged by hand', () => {
    saveLoggedResults([
      {
        id: 'r1',
        exerciseName: 'Ring row',
        catalogId: null,
        metric: 'reps',
        sets: [{ value: 8, weightKg: null }],
        performedAt: '2026-03-02T12:00:00.000Z',
        createdAt: '2026-03-02T12:00:00.000Z',
      },
    ])
    renderPage(<HistoryPage />)

    const card = within(screen.getByRole('article'))
    expect(card.getByText('Logged by hand')).toBeInTheDocument()
    expect(card.getByRole('link', { name: /Edit or delete Ring row/ })).toHaveAttribute(
      'href',
      '/log',
    )
  })

  it('reminds to back up after several workouts until dismissed', () => {
    saveSessions(
      Array.from({ length: 5 }, (_, index) => session(String(index), '2026-03-02T10:00:00.000Z')),
    )
    renderPage(<HistoryPage />)

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

    expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument()
    expect(backupReminderDue(loadSessions(), loadBackupStatus())).toBe(false)
  })
})

describe('Log a result', () => {
  function fill(name: string) {
    fireEvent.change(screen.getByLabelText('Exercise'), { target: { value: name } })
    fireEvent.change(screen.getByLabelText('Set 1 · Reps'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save result' }))
  }

  it('keeps the form and claims nothing when storage is full', () => {
    renderPage(<LogPage />)
    fillStorage()

    fill('Ring row')

    expect(screen.queryByText('Result saved.')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Exercise')).toHaveValue('Ring row')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save')
  })

  it('joins a typed catalog name to that exercise', () => {
    renderPage(<LogPage />)

    fill('  back SQUAT ')

    expect(loadLoggedResults()[0]?.catalogId).toBe('back-squat')
    expect(exerciseKey({ catalogId: null, exerciseName: 'Back squat' })).toBe('back-squat')
  })
})

describe('Progress chart', () => {
  it('writes out the metric, first and latest values and the change', () => {
    saveSessions([
      session('b', '2026-03-02T12:00:00.000Z', 60),
      session('a', '2026-01-05T12:00:00.000Z', 45),
    ])
    render(
      <MemoryRouter initialEntries={['/progress/bench-press']}>
        <Routes>
          <Route path="/progress/:exerciseSlug" element={<ExerciseProgressPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('img', {
        name: 'Bench press, Est. 1RM (kg): 60 kg on Jan 5, 2026, 80 kg on Mar 2, 2026, change +20 kg. Range 60 kg to 80 kg.',
      }),
    ).toBeInTheDocument()
  })
})

describe('backup', () => {
  it('carries favorites and accepts files without them', () => {
    window.localStorage.setItem('gimlagun:favoriteExercises', '["deadlift"]')
    const backup = createBackup()
    expect(backup.favorites).toEqual(['deadlift'])

    const older = { ...backup, favorites: undefined }
    expect(parseBackup(JSON.stringify(older))).not.toBeNull()
    expect(loadFavoriteExerciseKeys()).toEqual(['deadlift'])
  })
})
