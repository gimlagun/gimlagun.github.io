import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { loadPlans } from '@/lib/plans'
import { loadRoutines } from '@/lib/routines'
import { LibraryPlanPage } from './LibraryPlanPage'

function renderPage(libraryPlanId: string) {
  return render(
    <MemoryRouter initialEntries={[`/plans/library/${libraryPlanId}`]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/plans/library/:libraryPlanId" element={<LibraryPlanPage />} />
            <Route path="/plans/:planId" element={<div />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('LibraryPlanPage', () => {
  it('prefills the weekdays and saves the plan with library routines', () => {
    renderPage('beginner-full-body')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Beginner full body' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mon' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Thu' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Tue' })).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Tue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans()[0]?.days).toHaveLength(3)
    const routines = loadRoutines()
    expect(routines).toHaveLength(2)
    expect(routines.map((routine) => routine.libraryId).sort()).toEqual([
      'full-body-a',
      'full-body-b',
    ])
  })
})
