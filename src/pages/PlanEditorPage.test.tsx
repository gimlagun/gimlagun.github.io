import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { loadPlans } from '@/lib/plans'
import { loadRoutines } from '@/lib/routines'
import { PlanEditorPage } from './PlanEditorPage'

function renderPage() {
  return render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <PlanEditorPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('PlanEditorPage', () => {
  it('offers library routines and creates them only when the plan is saved', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Plan name'), { target: { value: 'My plan' } })
    const add = (value: string) =>
      fireEvent.change(screen.getByLabelText('Add a routine'), { target: { value } })
    add('library:full-body-a')
    add('library:full-body-b')
    fireEvent.click(screen.getByRole('button', { name: 'Move Full body B up' }))
    fireEvent.click(screen.getByRole('button', { name: 'About 4 times a week' }))

    // Picking a library routine does not create it yet.
    expect(loadRoutines()).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const routines = loadRoutines()
    expect(routines.map(({ libraryRoutineId }) => libraryRoutineId)).toEqual([
      'full-body-b',
      'full-body-a',
    ])
    expect(loadPlans()).toMatchObject([
      { timesPerWeek: 4, routineIds: routines.map(({ id }) => id) },
    ])
  })

  it('needs a routine, and can take one out again', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Plan name'), { target: { value: 'My plan' } })
    fireEvent.change(screen.getByLabelText('Add a routine'), {
      target: { value: 'library:full-body-a' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Remove Full body A' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Add at least one routine.')
    expect(loadPlans()).toEqual([])
  })
})
