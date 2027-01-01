import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { createBlock, createExercise, createFormat, createTarget } from '@/lib/blockHelpers'
import { createBackup, deleteAllData } from '@/lib/backup'
import { loadPlans, savePlans } from '@/lib/plans'
import { testPlan } from '@/test/plans'
import { loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { answerQuestion } from '@/test/question'

const routine: Routine = {
  id: 'routine-1',
  name: 'Push day',
  description: '',
  readySeconds: null,
  blocks: [
    createBlock(createFormat('untilDone'), {
      id: 'block-1',
      exercises: [
        createExercise({
          id: 'exercise-1',
          ref: { source: 'custom', name: 'Bench press', description: '' },
          targets: [createTarget({ metric: 'reps', value: 10 })],
        }),
      ],
      format: { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
    }),
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

async function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  // The first visit to a page also loads its chunk, which takes a while on a busy machine.
  await screen.findByRole('heading', { level: 1 }, { timeout: 15_000 })
}

const nav = () => within(screen.getByRole('navigation', { name: 'Main' }))

async function goTo(name: string, heading: string) {
  fireEvent.click(nav().getByRole('link', { name }))
  return screen.findByRole('heading', { level: 1, name: heading })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('app shell', { timeout: 20_000 }, () => {
  it('leaves the focus alone on the first load but titles the page', async () => {
    await renderAt('/routines')

    expect(document.title).toBe('What do you want to train today? - Gimlagun')
    expect(document.body).toHaveFocus()
  })

  it('keeps the header and moves focus to the heading on navigation', async () => {
    await renderAt('/routines')
    const logo = screen.getByRole('link', { name: 'Gimlagun' })

    const heading = await goTo('Plans', 'Training plans')

    await waitFor(() => expect(heading).toHaveFocus())
    expect(document.title).toBe('Training plans for strength, muscle and sport - Gimlagun')
    expect(screen.getByRole('link', { name: 'Gimlagun' })).toBe(logo)

    const back = await goTo('Train', 'What do you want to train today?')
    await waitFor(() => expect(back).toHaveFocus())
  })

  it('says what the app is in the title of the landing page', async () => {
    await renderAt('/')

    expect(document.title).toBe('Workouts for the gym and your sport - Gimlagun')
  })

  it('keeps the canonical address only on the page it belongs to', async () => {
    const link = document.createElement('link')
    link.rel = 'canonical'
    link.href = 'https://gimlagun.github.io/routines'
    const breadcrumbs = document.createElement('script')
    breadcrumbs.type = 'application/ld+json'
    document.head.append(link, breadcrumbs)
    await renderAt('/routines')
    expect(link).toBeInTheDocument()
    expect(breadcrumbs).toBeInTheDocument()

    await goTo('Plans', 'Training plans')
    await waitFor(() => expect(link).not.toBeInTheDocument())
    expect(breadcrumbs).not.toBeInTheDocument()
  })

  it('names Activity the same in the navigation and on its page', async () => {
    await renderAt('/routines')

    await goTo('Activity', 'Activity')
    expect(document.title).toBe('Activity - Gimlagun')
  })

  it.each([
    ['/log', 'Progress'],
    ['/data', 'Settings'],
    ['/profile', 'Settings'],
    ['/library', 'Train'],
  ])('marks the section of %s', async (path, name) => {
    await renderAt(path)

    expect(nav().getByRole('link', { name })).toHaveAttribute('aria-current', 'true')
  })

  it('skips to the content', async () => {
    await renderAt('/routines')

    fireEvent.click(screen.getByRole('link', { name: 'Skip to content' }))

    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('drops deleted data from the shared state without writing it back', async () => {
    saveRoutines([routine])
    await renderAt('/data')

    fireEvent.click(screen.getByRole('button', { name: /delete everything/i }))
    answerQuestion('Delete everything')
    fireEvent.click(screen.getByRole('link', { name: 'Back to settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    await goTo('Train', 'What do you want to train today?')

    expect(screen.queryByText('Push day')).not.toBeInTheDocument()
    expect(loadRoutines()).toEqual([])
  })

  it('shows restored routines and plans without a reload', async () => {
    saveRoutines([routine])
    savePlans([testPlan({ name: 'Upper / Lower', routineIds: [routine.id] })])
    const backup = JSON.stringify(createBackup())
    // jsdom does not implement File.text().
    const file = Object.assign(new File([backup], 'backup.json'), { text: async () => backup })
    deleteAllData()
    await renderAt('/data')

    await act(async () => {
      fireEvent.change(screen.getByLabelText(/choose|import|select/i, { selector: 'input' }), {
        target: { files: [file] },
      })
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Replace data' }))

    await goTo('Train', 'Train')
    expect(screen.getAllByText('Push day').length).toBeGreaterThan(0)
    await goTo('Plans', 'Training plans')
    expect(screen.getByText('Upper / Lower')).toBeInTheDocument()
    expect(loadPlans()).toHaveLength(1)
  })
})
