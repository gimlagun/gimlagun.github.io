import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadBackupStatus } from '@/lib/backupStatus'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { saveLoggedResults } from '@/lib/loggedResults'
import { updateProfile } from '@/lib/profile'
import { saveSessions, type PerformedItem, type WorkoutSession } from '@/lib/routines'
import { ProgressPage } from './ProgressPage'

function item(overrides: Partial<PerformedItem> = {}): PerformedItem {
  return {
    blockId: 'block-1',
    exerciseName: 'Pull-up',
    catalogId: 'pull-up',
    roundIndex: 0,
    setIndex: 0,
    target: { metric: 'reps', value: 8, weightKg: null, rpe: null },
    actual: { value: 8, weightKg: null, rpe: null, durationSeconds: null },
    completedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
    side: overrides.side ?? null,
  }
}

function session(id: string, finishedAt: string, items: PerformedItem[]): WorkoutSession {
  return {
    id,
    routineId: 'routine-1',
    routineName: 'Pull day',
    startedAt: finishedAt,
    finishedAt,
    durationSeconds: 1800,
    prescription: [],
    items,
    plan: null,
    notes: '',
  }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ProgressPage />
    </MemoryRouter>,
  )
}

function cardNames(): string[] {
  return screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent ?? '')
}

describe('ProgressPage', () => {
  it('links home while empty and demotes the log link', () => {
    saveSessions([])
    renderPage()
    expect(screen.getByRole('link', { name: 'Start a workout' })).toHaveAttribute(
      'href',
      '/routines',
    )
    expect(screen.getByRole('link', { name: 'Log a result' })).toHaveAttribute('href', '/log')
    expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument()
  })

  beforeEach(() => {
    saveSessions([
      session('s1', '2026-01-01T00:00:00.000Z', [item()]),
      session('s2', '2026-01-02T00:00:00.000Z', [item()]),
      session('s3', '2026-01-03T00:00:00.000Z', [
        item({ catalogId: 'push-up', exerciseName: 'Push-up' }),
      ]),
    ])
  })

  it('downloads the history, which does not count as a backup', () => {
    const createObjectURL = vi.fn(() => 'blob:history')
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }))
    const names: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download)
    })
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
    click.mockRestore()
    vi.unstubAllGlobals()

    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(names).toEqual([expect.stringMatching(/^gimlagun-history-\d{4}-\d\d-\d\d\.csv$/)])
    expect(loadBackupStatus().lastBackupAt).toBeNull()
  })

  it('collapses exercises without a trend into "Other exercises"', () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument()
    expect(screen.getByText('Other exercise (1)')).toBeInTheDocument()
  })

  it('puts a starred exercise first, remembers the star and removes it again', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Add Push-up to favorites' }))

    expect(cardNames()[0]).toBe('Push-up')
    expect(loadFavoriteExerciseKeys()).toEqual(['push-up'])
    expect(screen.getByRole('button', { name: 'Remove Push-up from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Remove Push-up from favorites' }))

    expect(loadFavoriteExerciseKeys()).toEqual([])
  })

  it('lists the sets performed under each session', () => {
    saveSessions([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: 8, weightKg: 20, rpe: null, durationSeconds: null } }),
        item({ setIndex: 1, actual: { value: 6, weightKg: 20, rpe: null, durationSeconds: null } }),
      ]),
    ])

    renderPage()

    expect(screen.getByLabelText('Sets performed')).toBeInTheDocument()
    expect(screen.getByText('8 × 20 kg')).toBeInTheDocument()
    expect(screen.getByText('6 × 20 kg')).toBeInTheDocument()
  })

  it('names catalog exercises in the current language, and keeps a name the user gave', () => {
    saveSessions([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ exerciseName: 'Dominada' }),
        item({ catalogId: 'push-up', exerciseName: 'My push-up' }),
      ]),
    ])
    renderPage()

    expect(cardNames()).toEqual(['Pull-up', 'My push-up'])
  })

  it('draws no line and writes no change when nothing changed', () => {
    renderPage()

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByText(/±/)).not.toBeInTheDocument()
  })

  it('applies the period to the figures of the card', () => {
    const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
    const lift = (weightKg: number) =>
      item({
        catalogId: 'bench-press',
        exerciseName: 'Bench press',
        actual: { value: 5, weightKg, rpe: null, durationSeconds: null },
      })
    saveSessions([
      session('old', ago(200), [lift(90), item()]),
      session('older', ago(210), [item()]),
      session('new', ago(5), [lift(70)]),
    ])
    renderPage()
    const card = () => screen.getByRole('heading', { name: 'Bench press' }).closest('article')
    expect(card()).toHaveTextContent('Heaviest weight90 kg5 reps')

    fireEvent.change(screen.getByLabelText('Period'), { target: { value: '3m' } })

    expect(card()).toHaveTextContent('Heaviest weight70 kg5 reps')
    expect(card()).toHaveTextContent('1 session')
    // Not done in the period: it waits below.
    expect(screen.getByText('Other exercise (1)')).toBeInTheDocument()
  })

  it('includes results logged by hand', () => {
    saveSessions([])
    saveLoggedResults([
      {
        id: 'result-1',
        exerciseName: 'Pull-up',
        catalogId: 'pull-up',
        metric: 'reps',
        sets: [
          { value: 12, weightKg: null },
          { value: 10, weightKg: null },
        ],
        performedAt: '2026-01-04T10:00:00.000Z',
        createdAt: '2026-01-04T10:05:00.000Z',
      },
    ])

    renderPage()

    expect(screen.getByRole('heading', { name: 'Pull-up' })).toBeInTheDocument()
    expect(screen.getAllByText('2 sets').length).toBeGreaterThan(0)
    expect(screen.getAllByText('12').length).toBeGreaterThan(0)
  })
})

describe('ProgressPage body weight', () => {
  const lift = item({
    catalogId: 'bench-press',
    exerciseName: 'Bench press',
    actual: { value: 1, weightKg: 100, rpe: null, durationSeconds: null },
  })

  beforeEach(() => saveSessions([session('s1', '2026-01-01T00:00:00.000Z', [lift])]))

  it('shows a barbell lift in body weights', () => {
    updateProfile({ bodyWeightKg: 80 })
    renderPage()

    expect(screen.getByText(/× your body weight/)).toHaveTextContent('≈ 1.3 × your body weight')
  })

  it('shows nothing without a body weight', () => {
    renderPage()

    expect(screen.queryByText(/your body weight/)).not.toBeInTheDocument()
  })
})

describe('ProgressPage summary', () => {
  const lift = (daysAgo: number, weightKg: number) => {
    const at = new Date(Date.now() - daysAgo * 86_400_000).toISOString()
    return session(`s${daysAgo}`, at, [
      item({
        catalogId: 'bench-press',
        exerciseName: 'Bench press',
        actual: { value: 5, weightKg, rpe: null, durationSeconds: null },
        confirmed: true,
      }),
    ])
  }

  it('starts with this week and the recent records', () => {
    saveSessions([lift(0, 65), lift(14, 60), lift(21, 55)])
    renderPage()

    expect(cardNames().slice(0, 2)).toEqual(['This week', 'Recent records'])
    const records = screen.getByRole('region', { name: 'Recent records' })
    expect(records).toHaveTextContent('Bench press · 65 kg')
    expect(screen.getByRole('region', { name: 'This week' })).toHaveTextContent('Chest · 1')
  })

  it('shows no summary when nothing is recent', () => {
    saveSessions([lift(60, 60)])
    renderPage()

    expect(cardNames()).toEqual(['Bench press'])
  })
})
