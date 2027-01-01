import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { setActiveWorkout, toRunRoutine } from '@/lib/activeWorkout'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { savePlans } from '@/lib/plans'
import {
  customExerciseRef,
  loadRoutines,
  saveRoutines,
  saveSessions,
  type Routine,
  type WorkoutSession,
} from '@/lib/routines'
import { createRun, start } from '@/lib/runClock'
import { loadStarterAnswers } from '@/lib/starter'
import { testPlan } from '@/test/plans'
import { RoutinesPage } from './RoutinesPage'

const stamp = '2026-12-01T10:00:00.000Z'

const routine = (id: string, extra: Partial<Routine> = {}): Routine => ({
  id,
  name: `${id} day`,
  description: '',
  blocks: [
    createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      {
        id: `${id}-block`,
        exercises: [createExercise({ id: `${id}-ex`, ref: customExerciseRef('Squat') })],
      },
    ),
  ],
  libraryRoutineId: null,
  createdAt: stamp,
  updatedAt: stamp,
  ...extra,
})

const session = (routineId: string, finishedAt: string): WorkoutSession => ({
  id: `s-${routineId}-${finishedAt}`,
  routineId,
  routineName: `${routineId} day`,
  startedAt: finishedAt,
  finishedAt,
  durationSeconds: 600,
  prescription: [],
  items: [],
  notes: '',
})

// Thursday, 24 December 2026.
const NOW = new Date(2026, 11, 24, 12, 0, 0)

const plan = (routineIds: string[], timesPerWeek = 3) => testPlan({ routineIds, timesPerWeek })

function Address() {
  const { pathname, search } = useLocation()
  return <output data-testid="address">{pathname + search}</output>
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/routines']}>
      <RoutinesProvider>
        <PlansProvider>
          <Address />
          <Routes>
            <Route path="/routines" element={<RoutinesPage />} />
            <Route path="/*" element={null} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const address = () => screen.getByTestId('address').textContent

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('home first run', () => {
  it('offers matches and starts one with a single tap', async () => {
    renderHome()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'What do you want to train today?',
    )
    expect(screen.queryByRole('heading', { name: 'Your routines' })).not.toBeInTheDocument()
    const starts = screen.getAllByRole('button', { name: /^Start / })
    expect(starts).toHaveLength(3)

    fireEvent.click(starts[0] as HTMLElement)

    await waitFor(() => expect(address()).toMatch(/^\/workout\//))
    expect(loadRoutines()).toHaveLength(1)
  })

  it('asks what brings you here below the matches, until the first workout', () => {
    const question = () => screen.queryByRole('heading', { name: 'What brings you here?' })
    const view = renderHome()
    const starts = screen.getAllByRole('button', { name: /^Start / })
    expect(
      (starts.at(-1) as HTMLElement).compareDocumentPosition(question() as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    view.unmount()
    saveSessions([session('legs', '2026-12-23T10:00:00.000Z')])
    renderHome()
    expect(question()).not.toBeInTheDocument()
  })

  it('changes the matches with the chips and remembers the answers', () => {
    const view = renderHome()
    const names = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    const before = names()

    fireEvent.click(screen.getByRole('button', { name: 'No equipment' }))
    fireEvent.click(screen.getByRole('button', { name: '20 min' }))

    expect(screen.getByRole('button', { name: 'No equipment' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(names()).not.toEqual(before)
    expect(loadStarterAnswers()).toEqual({ equipment: 'none', minutes: 20 })

    view.unmount()
    renderHome()
    expect(screen.getByRole('button', { name: 'No equipment' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('home with routines', () => {
  it('shows the next routine with a primary Start', () => {
    saveRoutines([routine('push')])
    renderHome()

    expect(screen.getByRole('heading', { level: 1, name: 'Train' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Next workout' })).toBeInTheDocument()
    expect(screen.getByText('Not done yet')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Start push day' })[0]).toHaveAttribute(
      'href',
      '/workout/push',
    )
    expect(screen.getByRole('heading', { name: 'Your routines' })).toBeInTheDocument()
  })

  it('says a workout was done today and keeps Start', () => {
    saveRoutines([routine('push'), routine('pull')])
    saveSessions([session('push', new Date(2026, 11, 24, 9, 0, 0).toISOString())])
    renderHome()

    expect(screen.getByText('Done today: push day')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Start push day' })[0]).toHaveAttribute(
      'href',
      '/workout/push',
    )
  })

  it('suggests nothing else while a workout is in progress', () => {
    const saved = routine('push')
    saveRoutines([saved])
    setActiveWorkout(start(createRun(toRunRoutine(saved), { readySeconds: 0 }), NOW.getTime()))
    renderHome()

    expect(screen.queryByRole('heading', { name: 'Next workout' })).not.toBeInTheDocument()
  })

  it('has the routines as rows, without their description', () => {
    saveRoutines([routine('push', { description: 'Long advice' })])
    renderHome()

    expect(screen.getByRole('heading', { level: 3, name: 'push day' })).toBeInTheDocument()
    expect(screen.queryByText('Long advice')).not.toBeInTheDocument()
  })

  it('leads from recent activity to that workout', () => {
    saveRoutines([routine('push')])
    saveSessions([session('push', '2026-12-20T10:00:00.000Z')])
    renderHome()

    expect(screen.getByRole('link', { name: /push day.*10 min/ })).toHaveAttribute(
      'href',
      '/history#session-s-push-2026-12-20T10:00:00.000Z',
    )
  })
})

describe('home suggestions', () => {
  const heading = () => screen.queryByRole('heading', { name: 'Fancy something else?' })

  it('offers other routines below the plan, and starts one', async () => {
    saveRoutines([routine('push')])
    savePlans([plan(['push'])])
    renderHome()

    expect(heading()).toBeInTheDocument()
    const suggested = screen.getAllByRole('button', { name: /^Start / })
    expect(suggested).toHaveLength(3)

    fireEvent.click(suggested[0] as HTMLElement)

    await waitFor(() => expect(address()).toMatch(/^\/workout\/[^?]+$/))
    expect(loadRoutines()).toHaveLength(2)
  })

  it('leaves them out while a workout is in progress', () => {
    const saved = routine('push')
    saveRoutines([saved])
    savePlans([plan(['push'])])
    setActiveWorkout(start(createRun(toRunRoutine(saved), { readySeconds: 0 }), NOW.getTime()))
    renderHome()

    expect(heading()).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'My plan' })).not.toBeInTheDocument()
  })
})

describe('home with a plan', () => {
  const at = (day: number) => new Date(2026, 11, day, 9, 0, 0).toISOString()

  it('has the next session, the last one, and the others one tap away', () => {
    saveRoutines([routine('push'), routine('pull'), routine('legs')])
    savePlans([plan(['push', 'pull', 'legs'])])
    saveSessions([session('push', at(21))])
    renderHome()

    expect(screen.getByRole('heading', { name: 'Next' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'My plan' })).toHaveAttribute('href', '/plans/plan-1')
    expect(screen.getByText('Last time: push day, 3 days ago')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start pull day' })).toHaveAttribute(
      'href',
      '/workout/pull',
    )
    expect(screen.queryByRole('link', { name: 'Start legs day' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Choose another' }))
    expect(
      screen.getAllByRole('link', { name: /^Start / }).map((link) => link.getAttribute('href')),
    ).toEqual(['/workout/pull', '/workout/legs', '/workout/push'])
  })

  it.each([
    [24, 'Done for today.'],
    [23, 'You trained yesterday. 3 times a week is enough, with a day of rest between.'],
  ])('suggests rest after a workout on day %i, and Start stays', (day, text) => {
    saveRoutines([routine('push'), routine('pull')])
    savePlans([plan(['push', 'pull'])])
    // Any workout asks for rest, also one that is not in the plan.
    saveSessions([session('other', at(day))])
    renderHome()

    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start push day' })).toBeInTheDocument()
  })

  it('goes on without a routine that is gone, and asks for one when none is left', () => {
    saveRoutines([routine('pull')])
    savePlans([plan(['gone', 'pull'])])
    const view = renderHome()
    expect(screen.getByRole('link', { name: 'Start pull day' })).toBeInTheDocument()
    view.unmount()

    savePlans([plan(['gone'])])
    renderHome()
    expect(screen.getByRole('link', { name: 'Edit plan' })).toBeInTheDocument()
  })

  const row = (name: string) => screen.queryByRole('heading', { level: 3, name })
  const openPlan = () => {
    const details = screen.getByText('2 routines').closest('details') as HTMLDetailsElement
    details.open = true
    fireEvent(details, new Event('toggle'))
  }

  it('folds the routines of the plan under its name', () => {
    saveRoutines([routine('push'), routine('pull'), routine('extra')])
    savePlans([plan(['push', 'pull'])])
    renderHome()

    expect(row('extra day')).toBeInTheDocument()
    expect(row('push day')).not.toBeInTheDocument()

    openPlan()
    expect(row('push day')).toBeInTheDocument()
  })

  it('looks inside the plan when searching', () => {
    saveRoutines([routine('push'), ...Array.from({ length: 9 }, (_, i) => routine(`other${i}`))])
    savePlans([plan(['push'])])
    renderHome()

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'push' } })
    expect(row('push day')).toBeInTheDocument()
    expect(row('other1 day')).not.toBeInTheDocument()
  })

  it('opens the plan for a routine that Undo brings back to it', () => {
    saveRoutines([routine('push'), routine('pull')])
    savePlans([plan(['push', 'pull'])])
    renderHome()
    openPlan()

    fireEvent.click(screen.getByRole('button', { name: 'More options · push day' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(row('push day')).not.toBeInTheDocument()

    const details = screen.getByText('1 routine').closest('details') as HTMLDetailsElement
    details.open = false
    fireEvent(details, new Event('toggle'))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(row('push day')).toHaveFocus()
  })
})
