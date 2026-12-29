import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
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
