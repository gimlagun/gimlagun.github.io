import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { loadPlans } from '@/lib/plans'
import { loadRoutines, saveRoutines } from '@/lib/routines'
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
  it('starts from the fewest times a week and saves the plan with library routines', () => {
    renderPage('beginner-full-body')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Beginner full body' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'About 2 times a week' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'About 3 times a week' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    fireEvent.click(screen.getByRole('button', { name: 'About 3 times a week' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const routines = loadRoutines()
    expect(loadPlans()[0]).toMatchObject({
      timesPerWeek: 3,
      routineIds: routines.map(({ id }) => id),
    })
    expect(routines).toHaveLength(2)
    expect(routines.map((routine) => routine.libraryRoutineId).sort()).toEqual([
      'full-body-a',
      'full-body-b',
    ])
  })

  it('lists the sessions once, and says how to follow the plan', () => {
    renderPage('barbell-5x5')

    expect(screen.getAllByText(/5×5 A/)).toHaveLength(1)
    // Its exercises are in the page for search engines, out of sight until the session is opened.
    const session = screen.getByRole('button', { name: /5×5 A/ })
    const panel = document.getElementById(session.getAttribute('aria-controls') ?? '')
    expect(panel).not.toBeVisible()
    fireEvent.click(session)
    expect(panel).toBeVisible()
    expect(screen.getByRole('heading', { name: 'How to follow it' })).toBeInTheDocument()
    expect(screen.getByText(/add 2.5 kg next time/)).toBeInTheDocument()

    // The saved plan keeps the advice, which is nowhere else once it is the user's.
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(loadPlans()[0]?.description).toMatch(/^The classic 5×5.*add 2.5 kg next time\.$/)
  })

  it('shows the exercises of a ready-made day without a way to change them', () => {
    renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: /^1\. / }))

    expect(screen.queryByRole('button', { name: /^Swap / })).not.toBeInTheDocument()
    expect(screen.getByText(/ready-made plan can't be changed here/)).toBeInTheDocument()
  })

  it("uses the library routine even when one of the user's has its name", () => {
    const first = renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    first.unmount()
    const [linked] = loadRoutines()
    if (!linked) {
      throw new Error('Expected the routine')
    }
    saveRoutines([...loadRoutines(), { ...linked, id: 'namesake', libraryRoutineId: null }])

    renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadRoutines()).toHaveLength(3)
    for (const plan of loadPlans()) {
      expect(plan.routineIds).toContain(linked.id)
      expect(plan.routineIds).not.toContain('namesake')
    }
  })

  it('restores the times a week and the name of a ready-made plan after leaving', () => {
    const first = renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: 'About 3 times a week' }))
    fireEvent.change(screen.getByLabelText('Plan name'), { target: { value: 'My version' } })
    first.unmount()

    renderPage('beginner-full-body')
    expect(screen.getByRole('button', { name: 'About 3 times a week' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))

    expect(screen.getByRole('button', { name: 'About 3 times a week' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByLabelText('Plan name')).toHaveValue('My version')

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans()[0]?.name).toBe('My version')
    expect(loadPlans()[0]?.timesPerWeek).toBe(3)
    expect(window.localStorage.getItem('gimlagun:form-drafts')).toBeNull()
  })

  it('stores nothing for an untouched or unknown plan, and ignores a damaged draft', () => {
    renderPage('beginner-full-body').unmount()
    renderPage('no-such-plan').unmount()
    expect(window.localStorage.getItem('gimlagun:form-drafts')).toBeNull()

    window.localStorage.setItem(
      'gimlagun:form-drafts',
      JSON.stringify({ 'library-plan:beginner-full-body': { timesPerWeek: 0 } }),
    )
    renderPage('beginner-full-body')
    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
  })
})
