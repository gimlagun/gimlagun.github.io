import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { savePlans, loadPlans, type TrainingPlan } from '@/lib/plans'
import { createSetsBlock } from '@/lib/blocks'
import { createExercise, customExerciseRef, saveRoutines, type Routine } from '@/lib/routines'

const routine: Routine = {
  id: 'legs',
  name: 'Leg day',
  description: '',
  blocks: [createSetsBlock({ exercise: createExercise({ ref: customExerciseRef('Squat') }) })],
  libraryId: null,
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
  await screen.findByRole('heading', { level: 1 }, { timeout: 5000 })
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
    expect(within(screen.getByRole('alert')).getByText(/looks incomplete/)).toBeInTheDocument()

    fireEvent.change(answer, { target: { value: '{' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
