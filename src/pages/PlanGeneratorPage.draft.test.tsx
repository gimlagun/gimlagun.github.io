import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { equipmentIds } from '@/data/exercises'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { blockExercises } from '@/lib/blocks'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { loadPlans, savePlans, type TrainingPlan } from '@/lib/plans'
import { localDateKey } from '@/lib/planProgress'
import { loadRoutines } from '@/lib/routines'
import { swapExerciseNumber } from '@/test/swapHelpers'
import { PlanGeneratorPage } from './PlanGeneratorPage'

const DRAFTS = 'gimlagun:form-drafts'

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

function storedDrafts(): Record<string, Record<string, unknown>> {
  return JSON.parse(window.localStorage.getItem(DRAFTS) ?? '{}')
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
function generate() {
  fireEvent.click(screen.getByRole('button', { name: 'Build muscle' }))
  fireEvent.click(screen.getByRole('button', { name: 'Advanced' }))
  fireEvent.click(screen.getByRole('button', { name: 'Generate plan' }))
}

function swapOnMonday(): string {
  fireEvent.click(screen.getByRole('button', { name: /^Mon/ }))
  return swapExerciseNumber()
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

describe('PlanGeneratorPage drafts', () => {
  it('keeps a swap after leaving, and clears the draft once the plan is saved', () => {
    const first = renderPage()
    generate()
    const alternative = swapOnMonday()
    first.unmount()

    renderPage()
    expect(screen.getByText('You have unsaved changes from last time.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Your plan' })).toBeInTheDocument()
    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(catalogIdsInRoutines()).toContain(alternative)
    expect(storedDrafts()).toEqual({})
  })

  it('keeps the rest of the draft when the start date was cleared', () => {
    const first = renderPage()
    generate()
    const alternative = swapOnMonday()
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '' } })
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(catalogIdsInRoutines()).toContain(alternative)
  })

  it('offers nothing after a saved plan, nor for a preview left untouched', () => {
    const first = renderPage()
    generate()
    expect(storedDrafts()).toEqual({})
    first.unmount()

    renderPage()
    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
  })

  it('forgets the draft on Discard', () => {
    const first = renderPage()
    generate()
    swapOnMonday()
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))

    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
    expect(storedDrafts()).toEqual({})
  })

  it('keeps the form answers of a restored draft', () => {
    const first = renderPage()
    generate()
    swapOnMonday()
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    window.confirm = () => true
    fireEvent.click(screen.getByRole('button', { name: 'Change answers' }))

    expect(screen.getByRole('button', { name: 'Build muscle' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Advanced' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('drops the draft when the answers are changed on purpose', () => {
    renderPage()
    generate()
    swapOnMonday()
    expect(Object.keys(storedDrafts())).toEqual(['generate'])

    window.confirm = () => true
    fireEvent.click(screen.getByRole('button', { name: 'Change answers' }))

    expect(storedDrafts()).toEqual({})
  })

  it('offers a refresh draft only for that plan, and still archives the old plan', () => {
    savePlans([generatedPlan()])
    const first = renderPage('/plans/generate?refresh=plan-refresh')
    swapOnMonday()
    expect(Object.keys(storedDrafts())).toEqual(['generate:plan-refresh'])
    first.unmount()

    const plain = renderPage()
    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
    plain.unmount()

    renderPage('/plans/generate?refresh=plan-refresh')
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans().find((plan) => plan.id === 'plan-refresh')?.status).toBe('archived')
    expect(loadPlans()).toHaveLength(2)
    expect(storedDrafts()).toEqual({})
  })

  it('ignores a damaged draft', () => {
    window.localStorage.setItem(
      DRAFTS,
      JSON.stringify({ generate: { source: { name: 'x' }, swaps: 3 } }),
    )
    renderPage()

    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
  })

  it('turns a past start date into today', () => {
    const first = renderPage()
    generate()
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2030-01-01' } })
    first.unmount()

    const drafts = storedDrafts()
    expect(drafts.generate?.startDate).toBe('2030-01-01')
    window.localStorage.setItem(
      DRAFTS,
      JSON.stringify({ generate: { ...drafts.generate, startDate: '2000-01-01' } }),
    )

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))

    expect(screen.getByLabelText('Start date')).toHaveValue(localDateKey(new Date()))
  })
})
