import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { equipmentIds } from '@/data/exercises'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { currentPlan, loadPlans, savePlans } from '@/lib/plans'
import { loadRoutines } from '@/lib/routines'
import { swapExerciseNumber } from '@/test/swapHelpers'
import { testPlan } from '@/test/plans'
import { PlanGeneratorPage } from './PlanGeneratorPage'
import { answerQuestion } from '@/test/question'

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
      block.exercises.flatMap((exercise) => {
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

function swapOnFirst(): string {
  fireEvent.click(screen.getByRole('button', { name: /^1\. / }))
  return swapExerciseNumber()
}

function generatedPlan() {
  return testPlan({
    id: 'plan-refresh',
    name: 'Old strength plan',
    generator: {
      options: {
        goal: 'strength',
        sport: null,
        experience: 'intermediate',
        timesPerWeek: 3,
        sessionMinutes: 60,
        equipment: [...equipmentIds],
        easeOn: [],
      },
      seed: 42,
    },
  })
}

describe('PlanGeneratorPage drafts', () => {
  it('keeps a swap after leaving, and clears the draft once the plan is saved', () => {
    const first = renderPage()
    generate()
    const alternative = swapOnFirst()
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
    swapOnFirst()
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))

    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
    expect(storedDrafts()).toEqual({})
  })

  it('keeps the form answers of a restored draft', () => {
    const first = renderPage()
    generate()
    swapOnFirst()
    first.unmount()

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change answers' }))
    answerQuestion('Discard changes')

    expect(screen.getByRole('button', { name: 'Build muscle' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Advanced' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('drops the draft when the answers are changed on purpose', () => {
    renderPage()
    generate()
    swapOnFirst()
    expect(Object.keys(storedDrafts())).toEqual(['generate'])

    fireEvent.click(screen.getByRole('button', { name: 'Change answers' }))
    answerQuestion('Discard changes')

    expect(storedDrafts()).toEqual({})
  })

  it('offers a refresh draft only for that plan, and lets the old plan wait', () => {
    savePlans([generatedPlan()])
    const first = renderPage('/plans/generate?refresh=plan-refresh')
    swapOnFirst()
    expect(Object.keys(storedDrafts())).toEqual(['generate:plan-refresh'])
    first.unmount()

    const plain = renderPage()
    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
    plain.unmount()

    renderPage('/plans/generate?refresh=plan-refresh')
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans()).toHaveLength(2)
    expect(currentPlan(loadPlans())?.id).not.toBe('plan-refresh')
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
})
