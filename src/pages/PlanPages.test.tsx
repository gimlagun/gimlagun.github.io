import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { savePlans, loadPlans, type TrainingPlan } from '@/lib/plans'
import { createBlock, createExercise } from '@/lib/blockHelpers'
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

const plan: TrainingPlan = {
  id: 'plan-1',
  name: 'Base',
  description: '',
  startDate: '2026-01-05',
  days: [
    { weekday: 3, routineId: 'legs' },
    { weekday: 5, routineId: 'legs' },
  ],
  status: 'active',
  generator: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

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
  // A Thursday, the day after a planned one.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 12))
  saveRoutines([routine])
  savePlans([plan])
})

afterEach(() => {
  vi.useRealTimers()
})

describe('plan pages', { timeout: 20_000 }, () => {
  it('shows the rest day, the next session and the missed one at home', async () => {
    await renderAt('/routines')

    expect(screen.getByText('Rest day · Next: Fri, Leg day')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start Leg day on Wed' })).toHaveAttribute(
      'href',
      '/workout/legs?plan=plan-1&week=1&weekday=3',
    )
  })

  it('puts today first on the plan page and remembers when it was archived', async () => {
    await renderAt('/plans/plan-1')
    expect(document.querySelector('main h2')).toHaveTextContent('Today')

    fireEvent.click(screen.getByText('Archive'))

    expect(document.querySelector('#plan-today-heading')).not.toBeInTheDocument()
    expect(loadPlans()[0]?.archivedAt).toBe('2026-01-08')
  })

  it('never saves a start date that could not be read back', async () => {
    await renderAt('/plans/plan-1/edit')

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '12026-01-05' } })
    fireEvent.submit(screen.getByLabelText('Start date').closest('form') as HTMLFormElement)

    expect(screen.getByText('Set a start date.')).toBeInTheDocument()
    expect(loadPlans()).toEqual([plan])
  })

  it('never creates a plan with a start date that could not be read back', async () => {
    await renderAt('/plans/library/barbell-5x5')

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '12026-01-05' } })
    fireEvent.submit(screen.getByLabelText('Start date').closest('form') as HTMLFormElement)

    expect(screen.getByLabelText('Start date')).toHaveAttribute('aria-invalid', 'true')
    expect(loadPlans()).toEqual([plan])
  })

  it('focuses the ready-made plans when linked to', async () => {
    await renderAt('/plans#ready-made-plans')

    expect(screen.getByRole('heading', { name: 'Ready-made plans' })).toHaveFocus()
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
