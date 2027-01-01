import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { savePlans, loadPlans } from '@/lib/plans'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { testPlan } from '@/test/plans'
import { customExerciseRef, saveRoutines, type Routine } from '@/lib/routines'

const routine: Routine = {
  id: 'legs',
  name: 'Leg day',
  description: '',
  blocks: [
    createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      { exercises: [createExercise({ ref: customExerciseRef('Squat') })] },
    ),
  ],
  libraryRoutineId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const plan = testPlan({ name: 'Base', routineIds: ['legs'], timesPerWeek: 2 })

async function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  // The first page with a figure loads every character scene, which is slow on a busy computer.
  await screen.findByRole('heading', { level: 1 }, { timeout: 15_000 })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 12))
  saveRoutines([routine])
  savePlans([plan])
})

afterEach(() => {
  vi.useRealTimers()
})

describe('plan pages', { timeout: 20_000 }, () => {
  it('has the next session at home, and never one that was missed', async () => {
    await renderAt('/routines')

    expect(screen.getByRole('link', { name: 'Start Leg day' })).toHaveAttribute(
      'href',
      '/workout/legs',
    )
    expect(document.body).not.toHaveTextContent(/missed/i)
  })

  it('puts what comes next first on the plan page, and lets the plan wait', async () => {
    await renderAt('/plans/plan-1')
    expect(document.querySelector('main h2')).toHaveTextContent('Next')

    fireEvent.click(screen.getByRole('button', { name: 'Stop using' }))
    expect(screen.queryByRole('link', { name: 'Start Leg day' })).not.toBeInTheDocument()
    expect(loadPlans()[0]?.currentSince).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Use this plan' }))
    expect(screen.getByRole('link', { name: 'Start Leg day' })).toBeInTheDocument()
  })

  it('says how often a ready-made plan is done, as a range only when it is one', async () => {
    await renderAt('/plans')

    expect(screen.getAllByText(/^2 or 3 times a week ·/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/^2 to 4 times a week ·/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/^3 or 6 times a week ·/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/^4 times a week ·/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/\d\/\d/)).not.toBeInTheDocument()
  })

  it('lists the plan in use and the ones that wait', async () => {
    savePlans([plan, testPlan({ id: 'other', name: 'Other', currentSince: null })])
    await renderAt('/plans')

    const section = (name: string) =>
      within(screen.getByRole('heading', { name }).closest('section') as HTMLElement)
    expect(section('Your plan now').getByRole('link', { name: 'Base' })).toBeInTheDocument()
    expect(section('Waiting').getByRole('link', { name: 'Other' })).toBeInTheDocument()
    expect(section('Waiting').getByRole('link', { name: 'Open plan' })).toBeInTheDocument()
  })

  it('focuses the ready-made plans when linked to', async () => {
    await renderAt('/plans#ready-made-plans')

    expect(screen.getByRole('heading', { name: 'Ready-made plans' })).toHaveFocus()
  })

  it('leaves the plans that somebody with only dumbbells can do, by group', async () => {
    await renderAt('/plans')
    expect(screen.getByText('30 plans')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'More filters' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dumbbell' }))

    const home = screen
      .getByRole('heading', { name: 'At home, with little equipment' })
      .closest('section') as HTMLElement
    expect(within(home).getByRole('link', { name: 'Home dumbbells' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Barbell 5×5' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'To gain strength and muscle' }),
    ).not.toBeInTheDocument()

    // Going to a plan and back keeps the filters.
    fireEvent.click(screen.getByRole('link', { name: 'Home dumbbells' }))
    fireEvent.click(await screen.findByRole('link', { name: 'Back to plans' }))
    expect(await screen.findByRole('link', { name: 'Home dumbbells' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Barbell 5×5' })).not.toBeInTheDocument()
  })

  it('says so when no ready-made plan matches', async () => {
    await renderAt('/plans?q=curling')

    expect(screen.getByText('No ready-made plan matches your filters.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make a plan' })).toBeInTheDocument()
  })

  it('has the medical notice in full before the first plan, and as a line after it', async () => {
    await renderAt('/plans')
    const notice = screen.getByRole('complementary', { name: /General guidance/ })
    expect(notice).not.toHaveTextContent(/physiotherapist/)

    fireEvent.click(within(notice).getByRole('link', { name: /When to ask/ }))
    expect(await screen.findByRole('heading', { name: 'Your health' })).toHaveFocus()

    cleanup()
    savePlans([])
    await renderAt('/plans')
    expect(screen.getByRole('complementary', { name: /General guidance/ })).toHaveTextContent(
      /physiotherapist/,
    )
  })

  it('shows the prompt when it cannot be copied and clears errors on edit', async () => {
    await renderAt('/plans/import')
    fireEvent.click(screen.getByRole('button', { name: 'Copy prompt' }))

    const prompt = await screen.findByRole('textbox', { name: 'Show prompt' })
    expect((prompt as HTMLTextAreaElement).value).toContain('planSourceVersion')

    const answer = screen.getByLabelText('AI answer')
    fireEvent.change(answer, { target: { value: '{"planSourceVersion": 1,' } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview plan' }))
    expect(within(screen.getByRole('alert')).getByText(/cut off or damaged/)).toBeInTheDocument()

    fireEvent.change(answer, { target: { value: '{' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
