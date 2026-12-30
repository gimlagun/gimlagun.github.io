import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadBackupStatus } from '@/lib/backupStatus'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { exercisePath } from '@/lib/exercisePath'
import { loadFavoriteExerciseKeys, saveFavoriteExerciseKeys } from '@/lib/favorites'
import { saveLoggedResults } from '@/lib/loggedResults'
import { updateProfile } from '@/lib/profile'
import { saveSessions, type PerformedItem, type WorkoutSession } from '@/lib/routines'
import { ExerciseProgressPage } from './ExerciseProgressPage'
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

const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

let visits = 0

/** A visit of its own: the page remembers how the list was left by history entry. */
function renderPage(address = '/progress') {
  visits += 1
  return render(
    <MemoryRouter initialEntries={[{ pathname: address, key: `visit-${visits}` }]}>
      <Routes>
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/progress/:exerciseSlug" element={<ExerciseProgressPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

/** The exercises in sight, in order. A closed `details` keeps its rows in the document. */
function rows(): HTMLElement[] {
  return within(screen.getByRole('region', { name: 'Exercises' }))
    .getAllByRole('link')
    .filter((link) => !link.closest('details:not([open])'))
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
      session('s1', ago(3), [item()]),
      session('s2', ago(2), [item()]),
      session('s3', ago(1), [item({ catalogId: 'push-up', exerciseName: 'Push-up' })]),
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

  it('lists the last result of each exercise and folds those without a trend', () => {
    renderPage()

    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent(/^Pull-up 8 reps$/)
    expect(screen.getByText('Other exercise (1)')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('folds what was not done lately, unless it is starred', () => {
    const old = item({ catalogId: 'push-up', exerciseName: 'Push-up' })
    saveSessions([
      session('s1', ago(60), [old]),
      session('s2', ago(50), [old]),
      session('s3', ago(2), [item()]),
      session('s4', ago(1), [item()]),
    ])
    const { unmount } = renderPage()
    expect(rows().map((row) => row.getAttribute('href'))).toEqual(['/progress/pull-up'])
    unmount()

    saveFavoriteExerciseKeys(['push-up'])
    renderPage()
    expect(rows().map((row) => row.getAttribute('href'))).toEqual([
      '/progress/push-up',
      '/progress/pull-up',
    ])
    expect(rows()[0]).toHaveTextContent(/^Favorite Push-up/)
  })

  it('writes the change of the period, and carries the period to the exercise', () => {
    const lift = (weightKg: number) =>
      item({
        catalogId: 'bench-press',
        exerciseName: 'Bench press',
        actual: { value: 1, weightKg, rpe: null, durationSeconds: null },
      })
    saveSessions([
      session('a', ago(200), [lift(50)]),
      session('b', ago(20), [lift(65)]),
      session('c', ago(5), [lift(70)]),
    ])
    renderPage()
    expect(rows()[0]).toHaveTextContent('Bench press 1 × 70 kg Est. 1RM +20 kg')

    fireEvent.change(screen.getByLabelText('Period'), { target: { value: '3m' } })
    expect(rows()[0]).toHaveTextContent('Est. 1RM +5 kg')

    fireEvent.click(rows()[0] as HTMLElement)
    expect(screen.getByLabelText('Period')).toHaveValue('3m')
    expect(screen.getByText('Heaviest weight').parentElement).toHaveTextContent('70 kg1 rep')
    expect(screen.getByText('2 sessions · 2 sets')).toBeInTheDocument()
  })

  it('searches every exercise, and going back returns to the same place', () => {
    saveSessions(
      [2, 1].map((day) =>
        session(
          `s${day}`,
          ago(day),
          Array.from({ length: 12 }, (_, index) =>
            item({ catalogId: null, exerciseName: `Movement ${String.fromCharCode(65 + index)}` }),
          ),
        ),
      ),
    )
    renderPage()
    expect(rows()).toHaveLength(12)

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'movement k' } })
    expect(rows()).toHaveLength(1)
    expect(screen.getByRole('status')).toHaveTextContent('1 exercise found')

    const scrollTo = vi.spyOn(window, 'scrollTo')
    vi.stubGlobal('scrollY', 640)
    fireEvent.click(rows()[0] as HTMLElement)
    vi.unstubAllGlobals()
    expect(screen.getByRole('heading', { level: 1, name: 'Movement K' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Back to progress' }))
    expect(screen.getByRole('searchbox')).toHaveValue('movement k')
    expect(rows()[0]).toHaveFocus()
    expect(scrollTo).toHaveBeenLastCalledWith(0, 640)

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz' } })
    expect(screen.getByRole('status')).toHaveTextContent('No exercises match your search.')
  })

  it('names catalog exercises in the current language, and keeps a name the user gave', () => {
    saveSessions([
      session('s1', ago(1), [
        item({ exerciseName: 'Dominada' }),
        item({ catalogId: 'push-up', exerciseName: 'My push-up' }),
      ]),
    ])
    renderPage()

    expect(rows().map((row) => row.textContent?.split(' 8 ')[0])).toEqual(['Pull-up', 'My push-up'])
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
    expect(rows()[0]).toHaveTextContent('Pull-up 12 reps')

    fireEvent.click(rows()[0] as HTMLElement)
    expect(screen.getByText('1 session · 2 sets')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Logged by hand' })).toHaveAttribute('href', '/log')
  })
})

describe('ExerciseProgressPage', () => {
  const lift = (value: number, weightKg: number, confirmed?: boolean) =>
    item({
      catalogId: 'bench-press',
      exerciseName: 'Bench press',
      actual: { value, weightKg, rpe: null, durationSeconds: null },
      confirmed,
    })

  it('lists the sets of each session, linked to its workout', () => {
    saveSessions([session('s1', ago(1), [lift(8, 20), lift(6, 20)])])
    renderPage('/progress/bench-press')

    expect(screen.getByLabelText('Sets performed')).toHaveTextContent('8 × 20 kg6 × 20 kg')
    expect(screen.getByRole('link', { name: 'Pull day' })).toHaveAttribute(
      'href',
      '/history#session-s1',
    )
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('says which sessions nobody confirmed, in the list and under the chart', () => {
    saveSessions([
      session('s1', ago(2), [lift(5, 50, true)]),
      session('s2', ago(1), [lift(5, 55, false)]),
    ])
    renderPage('/progress/bench-press')

    expect(screen.getByRole('img', { name: /^Bench press, Est\. 1RM/ })).toBeInTheDocument()
    expect(screen.getAllByText('Logged as planned, not confirmed')).toHaveLength(2)
  })

  it('stars the exercise and takes the star away', () => {
    saveSessions([session('s1', ago(1), [item({ catalogId: 'push-up', exerciseName: 'Push-up' })])])
    renderPage('/progress/push-up')

    fireEvent.click(screen.getByRole('button', { name: 'Add Push-up to favorites' }))
    expect(loadFavoriteExerciseKeys()).toEqual(['push-up'])

    const starred = screen.getByRole('button', { name: 'Remove Push-up from favorites' })
    expect(starred).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(starred)
    expect(loadFavoriteExerciseKeys()).toEqual([])
  })

  it('opens an exercise the user typed', () => {
    saveSessions([session('s1', ago(1), [item({ catalogId: null, exerciseName: '100% / Rope?' })])])
    renderPage(exercisePath('name:100% / rope?'))

    expect(screen.getByRole('heading', { level: 1, name: '100% / Rope?' })).toBeInTheDocument()
    expect(screen.queryByText('How to do it')).not.toBeInTheDocument()
  })

  it('has a way back from an unknown address', () => {
    renderPage('/progress/nothing-here')

    expect(
      screen.getByRole('heading', { level: 1, name: 'No results for this exercise' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to progress' })).toHaveAttribute(
      'href',
      '/progress',
    )
  })

  it('follows data replaced by a sync', () => {
    renderPage('/progress/bench-press')
    expect(screen.getByText('No results for this exercise')).toBeInTheDocument()

    saveSessions([session('s1', ago(1), [lift(5, 50)])])
    act(() => notifyDataReplaced())

    expect(screen.getByText('50 kg', { selector: 'dd' })).toBeInTheDocument()
  })

  it('shows a barbell lift in body weights, only with a body weight', () => {
    saveSessions([session('s1', ago(1), [lift(1, 100)])])
    const { unmount } = renderPage('/progress/bench-press')
    expect(screen.queryByText(/your body weight/)).not.toBeInTheDocument()
    unmount()

    updateProfile({ bodyWeightKg: 80 })
    renderPage('/progress/bench-press')
    expect(screen.getByText(/× your body weight/)).toHaveTextContent('≈ 1.3 × your body weight')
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

  it('starts with the last weeks, this one and the recent records', () => {
    saveSessions([lift(0, 65), lift(14, 60), lift(21, 55)])
    renderPage()

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Workouts per week', 'This week', 'Recent records', 'Exercises'])
    const weeks = within(screen.getByRole('region', { name: 'Workouts per week' }))
    expect(weeks.getAllByRole('listitem').map((week) => week.textContent)).toEqual([
      expect.stringMatching(/^Week of .+: 1 workout$/),
      expect.stringMatching(/^Week of .+: 1 workout$/),
      'This week: 1 workout',
    ])
    const records = screen.getByRole('region', { name: 'Recent records' })
    expect(records).toHaveTextContent('Bench press · 65 kg')
    expect(within(records).getByRole('link')).toHaveAttribute('href', '/progress/bench-press')
    expect(screen.getByRole('region', { name: 'This week' })).toHaveTextContent('Chest · 1')
  })

  it('shows no summary when nothing is recent', () => {
    saveSessions([lift(60, 60)])
    renderPage()

    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1)
    expect(rows()).toHaveLength(1)
  })
})
