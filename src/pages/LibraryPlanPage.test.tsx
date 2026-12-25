import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { loadPlans } from '@/lib/plans'
import { blockExercises } from '@/lib/blocks'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { loadRoutines } from '@/lib/routines'
import { swapExerciseNumber } from '@/test/swapHelpers'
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

  it('saves a swap in a ready-made day', () => {
    renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: /^Monday/ }))
    const alternative = swapExerciseNumber()

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const ids = loadRoutines().flatMap((routine) =>
      routine.blocks.flatMap(blockExercises).map((exercise) => exerciseCatalogId(exercise.ref)),
    )
    expect(ids).toContain(alternative)
    expect(loadRoutines().map((routine) => routine.libraryId)).toContain('full-body-a')
  })

  it('leaves the existing copy of a ready-made routine as it is', () => {
    const first = renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    const before = loadRoutines()
    first.unmount()

    renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: /^Monday/ }))
    swapExerciseNumber()
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    const after = loadRoutines()
    expect(after.slice(0, before.length)).toEqual(before)
    const added = after.slice(before.length)
    expect(added).toHaveLength(1)
    expect(added[0]?.libraryId).toBeNull()
    expect(added[0]?.name).toMatch(/ 2$/)
  })
  it('restores days, swap and name of a ready-made plan after leaving', () => {
    const first = renderPage('beginner-full-body')
    fireEvent.click(screen.getByRole('button', { name: 'Tue' }))
    fireEvent.click(screen.getByRole('button', { name: /^Monday/ }))
    const alternative = swapExerciseNumber()
    fireEvent.change(screen.getByLabelText('Plan name'), { target: { value: 'My version' } })
    first.unmount()

    renderPage('beginner-full-body')
    expect(screen.getByRole('button', { name: 'Tue' })).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }))

    expect(screen.getByRole('button', { name: 'Tue' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Plan name')).toHaveValue('My version')

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))

    expect(loadPlans()[0]?.name).toBe('My version')
    expect(loadPlans()[0]?.days).toHaveLength(3)
    const ids = loadRoutines().flatMap((routine) =>
      routine.blocks.flatMap(blockExercises).map((exercise) => exerciseCatalogId(exercise.ref)),
    )
    expect(ids).toContain(alternative)
    expect(window.localStorage.getItem('gimlagun:form-drafts')).toBeNull()
  })

  it('stores nothing for an untouched or unknown plan, and ignores a damaged draft', () => {
    renderPage('beginner-full-body').unmount()
    renderPage('no-such-plan').unmount()
    expect(window.localStorage.getItem('gimlagun:form-drafts')).toBeNull()

    window.localStorage.setItem(
      'gimlagun:form-drafts',
      JSON.stringify({ 'library-plan:beginner-full-body': { weekdays: [], swaps: {} } }),
    )
    renderPage('beginner-full-body')
    expect(screen.queryByText('You have unsaved changes from last time.')).not.toBeInTheDocument()
  })
})
