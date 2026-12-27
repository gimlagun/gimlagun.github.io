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
    fireEvent.change(screen.getByLabelText('Monday'), {
      target: { value: 'library:full-body-a' },
    })
    fireEvent.change(screen.getByLabelText('Wednesday'), {
      target: { value: 'library:full-body-a' },
    })

    // Picking a library day does not create the routine yet.
    expect(loadRoutines()).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const routines = loadRoutines()
    expect(routines).toHaveLength(1)
    expect(routines[0]?.libraryRoutineId).toBe('full-body-a')
    expect(loadPlans()[0]?.days).toHaveLength(2)
    expect(loadPlans()[0]?.days.every((day) => day.routineId === routines[0]?.id)).toBe(true)
  })
})
