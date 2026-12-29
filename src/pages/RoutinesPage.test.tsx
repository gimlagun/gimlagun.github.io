import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { setActiveWorkout, toRunRoutine } from '@/lib/activeWorkout'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { savePlans, type TrainingPlan } from '@/lib/plans'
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

const session = (
  routineId: string,
  finishedAt: string,
  plan: WorkoutSession['plan'] = null,
): WorkoutSession => ({
  id: `s-${routineId}-${finishedAt}`,
  routineId,
  routineName: `${routineId} day`,
  startedAt: finishedAt,
  finishedAt,
  durationSeconds: 600,
  prescription: [],
  items: [],
  plan,
  notes: '',
})

// Thursday, 24 December 2026.
const NOW = new Date(2026, 11, 24, 12, 0, 0)

const plan = (days: TrainingPlan['days']): TrainingPlan => ({
  id: 'plan-1',
  name: 'My plan',
  description: '',
  startDate: '2026-12-07',
  days,
  status: 'active',
  generator: null,
  createdAt: stamp,
  updatedAt: stamp,
})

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
    expect(screen.getByRole('link', { name: 'Start push day' })).toHaveAttribute(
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
    expect(screen.getByRole('link', { name: 'Start push day' })).toHaveAttribute(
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
})

describe('home suggestions', () => {
  const heading = () => screen.queryByRole('heading', { name: 'Fancy something else?' })

  it('offers other routines on a day with a planned one, and starts one', async () => {
    saveRoutines([routine('push')])
    savePlans([plan([{ weekday: 4, routineId: 'push' }])])
    renderHome()

    const starts = screen.getAllByRole('link', { name: 'Start' })
    expect(starts[0]).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/workout\/push\?plan=plan-1/),
    )
    expect(heading()).toBeInTheDocument()
    const suggested = screen.getAllByRole('button', { name: /^Start / })
    expect(suggested).toHaveLength(3)

    fireEvent.click(suggested[0] as HTMLElement)

    await waitFor(() => expect(address()).toMatch(/^\/workout\/[^?]+$/))
    expect(loadRoutines()).toHaveLength(2)
  })

  it('offers them on a rest day too', () => {
    saveRoutines([routine('push')])
    savePlans([plan([{ weekday: 1, routineId: 'push' }])])
    renderHome()

    expect(heading()).toBeInTheDocument()
  })

  it('leaves them out while a workout is in progress', () => {
    const saved = routine('push')
    saveRoutines([saved])
    savePlans([plan([{ weekday: 4, routineId: 'push' }])])
    setActiveWorkout(start(createRun(toRunRoutine(saved), { readySeconds: 0 }), NOW.getTime()))
    renderHome()

    expect(heading()).not.toBeInTheDocument()
  })
})

describe('home with a plan on a rest day', () => {
  it('links Do it today to the next planned workout', () => {
    saveRoutines([routine('push')])
    savePlans([plan([{ weekday: 1, routineId: 'push' }])])
    renderHome()

    const link = screen.getByRole('link', { name: 'Do push day today' })
    expect(link).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/workout\/push\?plan=plan-1&week=/),
    )
    expect(link).toHaveAttribute('href', expect.stringContaining('weekday=1'))
    expect(screen.getByRole('link', { name: 'My plan' })).toHaveAttribute('href', '/plans/plan-1')
  })

  it('does not offer it after a workout of the plan today', () => {
    saveRoutines([routine('push')])
    savePlans([plan([{ weekday: 1, routineId: 'push' }])])
    saveSessions([
      session('push', new Date(2026, 11, 24, 9, 0, 0).toISOString(), {
        planId: 'plan-1',
        planName: 'My plan',
        weekIndex: 3,
        weekday: 1,
      }),
    ])
    renderHome()

    expect(screen.queryByRole('link', { name: /today$/ })).not.toBeInTheDocument()
    expect(screen.getByText(/^Done today/)).toBeInTheDocument()
  })

  it('does not offer it after a workout outside the plan today', () => {
    saveRoutines([routine('push')])
    savePlans([plan([{ weekday: 1, routineId: 'push' }])])
    saveSessions([session('push', new Date(2026, 11, 24, 9, 0, 0).toISOString(), null)])
    renderHome()

    expect(screen.queryByRole('link', { name: /today$/ })).not.toBeInTheDocument()
    expect(screen.getByText(/^Rest day/)).toBeInTheDocument()
  })
})
