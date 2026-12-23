import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { saveLoggedResults } from '@/lib/loggedResults'
import { saveSessions, type PerformedItem, type WorkoutSession } from '@/lib/routines'
import { ProgressPage } from './ProgressPage'

function item(overrides: Partial<PerformedItem> = {}): PerformedItem {
  return {
    blockId: 'block-1',
    exerciseName: 'Pull-up',
    catalogId: 'pull-up',
    roundIndex: 0,
    setIndex: 0,
    target: { metric: 'reps', value: 8, weightKg: null },
    actual: { value: 8, weightKg: null },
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

  it('puts a starred exercise first and remembers the star', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Add Push-up to favorites' }))

    expect(cardNames()[0]).toBe('Push-up')
    expect(loadFavoriteExerciseKeys()).toEqual(['push-up'])
    expect(screen.getByRole('button', { name: 'Remove Push-up from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('removes the star again', () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Add Push-up to favorites' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Push-up from favorites' }))

    expect(loadFavoriteExerciseKeys()).toEqual([])
  })

  it('lists the sets performed under each session', () => {
    saveSessions([
      session('s1', '2026-01-01T00:00:00.000Z', [
        item({ actual: { value: 8, weightKg: 20 } }),
        item({ setIndex: 1, side: 'right', actual: { value: 6, weightKg: 20 } }),
      ]),
    ])

    renderPage()

    expect(screen.getByLabelText('Sets performed')).toBeInTheDocument()
    expect(screen.getByText('8 × 20 kg')).toBeInTheDocument()
    expect(screen.getByText('Right · 6 × 20 kg')).toBeInTheDocument()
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
