import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { equipmentIds } from '@/data/exercises'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { blockExercises } from '@/lib/blocks'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { loadPlans, savePlans, type TrainingPlan } from '@/lib/plans'
import { loadRoutines } from '@/lib/routines'
import { saveStarterAnswers } from '@/lib/starter'
import { PlanGeneratorPage } from './PlanGeneratorPage'

function renderPage(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <PlanGeneratorPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

function catalogIdsInRoutines(): string[] {
  return loadRoutines().flatMap((routine) =>
    routine.blocks.flatMap((block) =>
      blockExercises(block).flatMap((exercise) => {
        const id = exerciseCatalogId(exercise.ref)
        return id ? [id] : []
      }),
    ),
  )
}

/** Answers that no ready-made plan fits, so the generator builds routines. */
function chooseGeneratedAnswers() {
  fireEvent.click(screen.getByRole('button', { name: 'Build muscle' }))
  fireEvent.click(screen.getByRole('button', { name: 'Advanced' }))
}

function generatedPlan(): TrainingPlan {
  return {
    id: 'plan-refresh',
    name: 'Old strength plan',
    description: '',
    startDate: '2026-01-05',
    days: [],
    status: 'active',
    generator: {
      options: {
        goal: 'strength',
        sport: null,
        experience: 'intermediate',
        weekdays: [1, 3, 5],
        sessionMinutes: 60,
        equipment: [...equipmentIds],
        easeOn: [],
      },
      seed: 42,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('PlanGeneratorPage', () => {
  it('starts from the answers given on the home', () => {
    saveStarterAnswers({ equipment: 'none', minutes: 20 })
    renderPage()

    expect(screen.getByRole('button', { name: '20 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'None' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the usual defaults without home answers', () => {
    renderPage()

    expect(screen.getByRole('button', { name: '45 min' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Full gym' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('links to the other ways to create a plan, but not when refreshing', () => {
    const { unmount } = renderPage()

    expect(screen.getByRole('heading', { name: 'Other ways to create a plan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Ready-made/ })).toHaveAttribute(
      'href',
      '/plans#ready-made-plans',
    )
    expect(screen.getByRole('link', { name: /Create with AI/ })).toHaveAttribute(
      'href',
      '/plans/import',
    )
    expect(screen.getByRole('link', { name: /Build manually/ })).toHaveAttribute(
      'href',
      '/plans/new/manual',
    )
    unmount()

    savePlans([generatedPlan()])
    renderPage('/plans/generate?refresh=plan-refresh')
    expect(screen.queryByText('Other ways to create a plan')).not.toBeInTheDocument()
  })

  it('turns the questions into a preview and saves the plan and its routines', () => {
    renderPage()
    chooseGeneratedAnswers()

    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Weekly sets per muscle' })).toBeInTheDocument()
    expect(
      screen.getByRole('complementary', { name: 'General guidance, not professional advice' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans()).toHaveLength(1)
    expect(loadRoutines().length).toBeGreaterThan(0)
    expect(loadPlans()[0]?.days.length).toBe(3)
  })

  it('refreshes a generated plan and archives the old one on save', () => {
    savePlans([generatedPlan()])
    renderPage('/plans/generate?refresh=plan-refresh')

    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.getByText(/Refreshing Old strength plan/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const plans = loadPlans()
    expect(plans).toHaveLength(2)
    expect(plans.find((plan) => plan.id === 'plan-refresh')?.status).toBe('archived')
  })

  it('swaps an exercise and saves the alternative', () => {
    renderPage()
    chooseGeneratedAnswers()
    fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))

    fireEvent.click(screen.getByRole('button', { name: /^Mon/ }))

    const swaps = screen.getAllByLabelText(/^Swap /) as HTMLSelectElement[]
    const swap = swaps[0]
    expect(swap).toBeDefined()
    if (!swap) {
      return
    }

    const alternative = swap.options[1]?.value
    expect(alternative).toBeTruthy()
    fireEvent.change(swap, { target: { value: alternative } })

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(catalogIdsInRoutines()).toContain(alternative)
  })
})
