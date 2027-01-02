import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { limitationRules } from '@/data/planTemplates'
import { createBlock, createFormat } from '@/lib/blockHelpers'
import { loadGeneratorOptions } from '@/lib/planGeneratorOptions'
import {
  loadRoutineGeneratorOptions,
  saveRoutineGeneratorOptions,
} from '@/lib/routineGeneratorOptions'
import { loadProfile, updateProfile } from '@/lib/profile'
import { loadRoutines, saveRoutines, saveSessions } from '@/lib/routines'
import { LibraryPage } from './LibraryPage'
import { RoutineGeneratorPage } from './RoutineGeneratorPage'
import { RoutinesPage } from './RoutinesPage'
import { answerQuestion } from '@/test/question'

function Location() {
  const { pathname, state } = useLocation()
  return <p data-testid="location">{`${pathname} ${JSON.stringify(state)}`}</p>
}

function renderPage() {
  return render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <RoutineGeneratorPage />
          <Location />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

const routineName = () => screen.getByRole('heading', { level: 2 }).textContent

/** The names of the exercises shown, from their swap buttons. */
function exercises(): string {
  return screen
    .getAllByRole('button', { name: /^Swap / })
    .map((button) => button.getAttribute('aria-label'))
    .join()
}

/** Removes the first exercise, which counts as an edit. */
function editRoutine() {
  fireEvent.click(screen.getAllByRole('button', { expanded: false })[0] as HTMLElement)
  press('Remove exercise')
}

/** The line with the answers about the user. */
const aboutYou = () => screen.getByText('About you').closest('summary') as HTMLElement

describe('RoutineGeneratorPage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('shows a routine from the default answers', () => {
    renderPage()

    expect(screen.getByRole('button', { name: 'Surprise me' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '30 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(routineName()).toContain('30 min')
    expect(exercises()).not.toBe('')
  })

  it('leads to the AI for what the form cannot say', () => {
    renderPage()
    expect(
      screen.getByRole('link', { name: 'Something more specific? Ask your AI' }),
    ).toHaveAttribute('href', '/routines/import?create')
  })

  it('follows the time and the focus', () => {
    renderPage()
    press('45 min')
    expect(routineName()).toContain('45 min')

    press('Lower body')
    expect(routineName()).toBe('Lower body, 45 min')
  })

  it('hides the goal for mobility', () => {
    renderPage()
    press('Mobility')

    expect(screen.queryByRole('button', { name: 'Build muscle' })).not.toBeInTheDocument()
  })

  it('gives another routine', () => {
    renderPage()
    press('Upper body')
    const before = exercises()
    press('Another one')

    expect(exercises()).not.toBe(before)
    expect(screen.getByRole('status')).toHaveTextContent('New routine:')
  })

  it('asks before dropping edits', () => {
    renderPage()
    press('Full body')
    editRoutine()
    const edited = exercises()

    press('45 min')
    answerQuestion('Keep editing')
    press('Another one')
    answerQuestion('Keep editing')

    expect(exercises()).toBe(edited)
    expect(routineName()).toBe('Full body, 30 min')

    press('45 min')
    answerQuestion('Discard changes')
    expect(routineName()).toBe('Full body, 45 min')
  })

  it('saves one routine and goes to the workout', () => {
    renderPage()
    press('Start')

    const [routine, ...others] = loadRoutines()
    expect(others).toEqual([])
    expect(routine?.libraryRoutineId).toBeNull()
    expect(screen.getByTestId('location')).toHaveTextContent(`/workout/${routine?.id}`)
  })

  it('saves once when Start is pressed twice', () => {
    renderPage()
    const start = screen.getByRole('button', { name: 'Start' })
    fireEvent.click(start)
    fireEvent.click(start)

    expect(loadRoutines()).toHaveLength(1)
  })

  it('saves for later under a free name', () => {
    const first = renderPage()
    press('Full body')
    press('Save for later')
    first.unmount()
    renderPage()
    press('Save for later')

    const routines = loadRoutines()
    expect(routines.map((routine) => routine.name)).toEqual([
      'Full body, 30 min',
      'Full body, 30 min 2',
    ])
    expect(screen.getByTestId('location')).toHaveTextContent(
      `/routines/${routines[1]?.id} {"added":true}`,
    )
  })

  it('shows only the note when the answers leave none of the focus', () => {
    // No answers do today, so the only push left for sore wrists is ruled out here.
    const { wrists } = limitationRules
    const { excludeIds } = wrists
    wrists.excludeIds = [...excludeIds, 'fist-push-up']
    onTestFinished(() => {
      wrists.excludeIds = excludeIds
    })
    saveRoutineGeneratorOptions({
      focus: 'full-body',
      goal: 'fitness',
      minutes: 45,
      experience: 'beginner',
      equipment: [],
      easeOn: ['wrists'],
      seed: 1,
    })
    renderPage()
    press('Push')

    expect(screen.getByRole('status')).toHaveTextContent('Push: no exercise fits these answers.')
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Back to routines',
      'Something more specific? Ask your AI',
    ])
    for (const name of [/^Swap /, 'Another one', 'Start', 'Save for later']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    }

    press('Lower body')
    expect(routineName()).toContain('Lower body')
    expect(exercises()).not.toBe('')
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })

  it('remembers the answers, apart from those of the plan generator', () => {
    const first = renderPage()
    press('Upper body')
    press('45 min')
    const before = exercises()
    first.unmount()
    renderPage()

    expect(screen.getByRole('button', { name: 'Upper body' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '45 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(exercises()).not.toBe(before)
    expect(loadRoutineGeneratorOptions()?.focus).toBe('upper')
    expect(loadGeneratorOptions()).toBeNull()
  })

  it('brings the edits back until starting over', () => {
    const first = renderPage()
    press('Full body')
    const generated = exercises()
    editRoutine()
    const edited = exercises()
    first.unmount()
    const second = renderPage()

    expect(exercises()).toBe(edited)
    press('Start over')
    answerQuestion('Discard changes')
    expect(exercises()).toBe(generated)
    second.unmount()
    renderPage()
    expect(screen.queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument()
  })
})

describe('the reason for a surprise', () => {
  beforeEach(() => localStorage.clear())

  function trainLegs(daysAgo = 1) {
    const day = new Date()
    day.setDate(day.getDate() - daysAgo)
    const at = day.toISOString()
    saveSessions([
      {
        id: 'session',
        routineId: 'mine',
        routineName: 'Mine',
        startedAt: at,
        finishedAt: at,
        durationSeconds: 60,
        prescription: [],
        items: [
          {
            blockId: 'block',
            exerciseName: 'Back squat',
            catalogId: 'back-squat',
            roundIndex: 0,
            setIndex: 0,
            side: null,
            target: { metric: 'reps', value: 8, weightKg: null, rpe: null },
            actual: { value: 8, weightKg: null, rpe: null, durationSeconds: null },
            completedAt: at,
          },
        ],
        notes: '',
      },
    ])
  }

  const reason = 'Chosen because you trained legs yesterday.'

  it('is said when recent work steered the choice', () => {
    trainLegs()
    renderPage()

    expect(screen.getByText(reason)).toBeInTheDocument()
    press('Lower body')
    expect(screen.queryByText(reason)).not.toBeInTheDocument()
  })

  it('asks about a break, starts easier and remembers the answer', () => {
    const label = 'Coming back after a break?'
    trainLegs()
    const first = renderPage()
    expect(screen.queryByRole('group', { name: label })).not.toBeInTheDocument()
    first.unmount()

    localStorage.clear()
    trainLegs(40)
    const second = renderPage()
    press('Full body')
    expect(screen.getByRole('button', { name: 'Start easier' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText(/An easier start after your break/)).toBeInTheDocument()
    press('As usual')
    expect(screen.queryByText(/An easier start after your break/)).not.toBeInTheDocument()
    second.unmount()
    renderPage()
    expect(screen.getByRole('button', { name: 'As usual' })).toHaveAttribute('aria-pressed', 'true')
    press('Mobility')
    expect(screen.queryByRole('group', { name: label })).not.toBeInTheDocument()
  })

  it('is left out without history', () => {
    renderPage()

    expect(screen.queryByText(/^Chosen /)).not.toBeInTheDocument()
  })

  it('keeps the name of an edited routine after a later workout', () => {
    const first = renderPage()
    editRoutine()
    const name = routineName()
    first.unmount()
    trainLegs()
    renderPage()

    expect(routineName()).toBe(name)
    expect(screen.queryByText(reason)).not.toBeInTheDocument()
  })
})

describe('links to the routine generator', () => {
  beforeEach(() => localStorage.clear())

  function renderAt(page: ReactNode) {
    render(
      <MemoryRouter>
        <RoutinesProvider>
          <PlansProvider>{page}</PlansProvider>
        </RoutinesProvider>
      </MemoryRouter>,
    )
  }

  const expectLink = () =>
    expect(screen.getByRole('link', { name: 'Make me a routine' })).toHaveAttribute(
      'href',
      '/routines/generate',
    )

  it('is offered on the first visit', () => {
    renderAt(<RoutinesPage />)

    expectLink()
  })

  it('is offered next to New routine', () => {
    saveRoutines([
      {
        id: 'mine',
        name: 'Mine',
        description: '',
        blocks: [createBlock(createFormat('untilDone'))],
        libraryRoutineId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    renderAt(<RoutinesPage />)

    expectLink()
  })

  it('is offered when a library search finds nothing', () => {
    renderAt(<LibraryPage />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzzzz' } })

    expectLink()
  })
})

describe('RoutineGeneratorPage profile', () => {
  beforeEach(() => localStorage.clear())

  const pressed = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true'

  it('starts from the profile over the remembered answers', () => {
    const { unmount } = renderPage()
    press('Beginner')
    unmount()
    updateProfile({ experience: 'advanced', easeOn: ['knees'] })
    renderPage()

    expect(pressed('Advanced')).toBe(true)
    expect(pressed('Knees')).toBe(true)
    expect(aboutYou()).toHaveTextContent('Advanced · Full gym · go easy on: knees')
  })

  it('leaves the profile alone and the line follows when an answer changes', () => {
    updateProfile({ experience: 'advanced' })
    renderPage()
    press('Beginner')

    expect(loadProfile()?.experience).toBe('advanced')
    expect(aboutYou()).toHaveTextContent('Beginner')
    expect(aboutYou()).not.toHaveTextContent('Advanced')
  })

  it('invites to set up a profile only when there is none', () => {
    const { unmount } = renderPage()
    expect(screen.getByRole('link', { name: 'Set up your profile' })).toBeInTheDocument()
    expect(loadProfile()).toBeNull()
    unmount()

    updateProfile({ experience: 'advanced' })
    renderPage()
    expect(screen.queryByRole('link', { name: 'Set up your profile' })).not.toBeInTheDocument()
    expect(screen.getByText(/leave your profile as it is/)).toBeInTheDocument()
  })
})

describe('RoutineGeneratorPage balance work', () => {
  beforeEach(() => localStorage.clear())

  const choice = (name: string) => screen.getByRole('button', { name })

  it('starts from the profile, without writing it, and drops the option by age', () => {
    updateProfile({ balance: true })
    renderPage()

    expect(choice('Always')).toHaveAttribute('aria-pressed', 'true')
    expect(loadRoutineGeneratorOptions()?.balance).toBe(true)
    expect(aboutYou()).toHaveTextContent('· balance work')

    fireEvent.click(choice('By age'))
    expect(loadRoutineGeneratorOptions()).not.toHaveProperty('balance')
    expect(loadProfile()?.balance).toBe(true)
    expect(aboutYou()).not.toHaveTextContent('balance work')
  })

  it('asks about balance when the profile says nothing about it', () => {
    updateProfile({ experience: 'beginner' })
    renderPage()
    fireEvent.click(choice('Always'))

    expect(aboutYou()).toHaveTextContent('Beginner · Full gym · balance work')
    expect(loadProfile()?.balance).toBeNull()
  })
})

describe('RoutineGeneratorPage cardio outside the app', () => {
  beforeEach(() => localStorage.clear())

  it('starts from the profile and asks only where it counts', () => {
    updateProfile({ otherCardio: 'plenty' })
    renderPage()
    press('Full body')
    press('General fitness')
    press('45 min')

    expect(screen.getByRole('button', { name: 'Plenty' })).toHaveAttribute('aria-pressed', 'true')
    expect(aboutYou()).toHaveTextContent('plenty of cardio outside the app')
    expect(screen.queryByText(/ends with easy cardio/)).not.toBeInTheDocument()

    press('Little or none')
    expect(screen.getByText(/ends with easy cardio/)).toBeInTheDocument()
    expect(loadProfile()?.otherCardio).toBe('plenty')

    press('Build muscle')
    expect(screen.queryByRole('button', { name: 'Plenty' })).not.toBeInTheDocument()
  })
})

describe('the sports of the profile', () => {
  it('are named only when they shape the routine', () => {
    updateProfile({ experience: 'beginner', sports: ['tennis'] })
    renderPage()
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

    press('General fitness')
    press('45 min')
    press('Full body')
    expect(aboutYou()).toHaveTextContent('Tennis')
    press('Upper body')
    expect(aboutYou()).not.toHaveTextContent('Tennis')
    press('Surprise me')
    const fullBody = screen.queryByRole('heading', { name: /^Full body/ }) !== null
    expect(/Tennis/.test(aboutYou().textContent ?? '')).toBe(fullBody)
  })
})

describe('the sport focus', () => {
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
  const sport = () => screen.getByRole('combobox', { name: 'Sport' })

  it('lists the sports of the profile first and starts from them', () => {
    updateProfile({ sports: ['tennis', 'skiing'] })
    renderPage()
    expect(screen.queryByRole('combobox', { name: 'Sport' })).not.toBeInTheDocument()
    press('Sport')

    expect(sport()).toHaveValue('tennis')
    const options = Array.from(sport().querySelectorAll('option'), ({ value }) => value)
    expect(options.slice(0, 3)).toEqual(['tennis', 'skiing', 'running'])
    expect(options).toHaveLength(14)
    expect(screen.getByRole('heading', { name: /^Tennis prep/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Build muscle' })).not.toBeInTheDocument()

    fireEvent.change(sport(), { target: { value: 'climbing' } })
    expect(screen.getByRole('heading', { name: /^Climbing prep/ })).toBeInTheDocument()
  })

  it('remembers the sport, unless the profile names others', () => {
    const { unmount } = renderPage()
    press('Sport')
    fireEvent.change(sport(), { target: { value: 'climbing' } })
    unmount()
    const again = renderPage()
    expect(sport()).toHaveValue('climbing')
    again.unmount()

    updateProfile({ sports: ['skiing'] })
    renderPage()
    expect(sport()).toHaveValue('skiing')
  })
})

describe('the way to the result', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is offered while the routine is further down, and goes to it', () => {
    let report: IntersectionObserverCallback = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          report = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    const place = (isIntersecting: boolean, top: number) =>
      act(() =>
        report(
          [{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        ),
      )
    renderPage()
    const see = () => screen.queryByRole('button', { name: /^See the routine: / })
    expect(see()).not.toBeInTheDocument()

    place(false, 900)
    fireEvent.click(see() as HTMLElement)
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus()

    place(true, 100)
    expect(see()).not.toBeInTheDocument()
    place(false, -900)
    expect(see()).not.toBeInTheDocument()
  })
})
