import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { PlanEditorPage } from './PlanEditorPage'
import { RoutineEditorPage } from './RoutineEditorPage'

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/routines/new" element={<RoutineEditorPage />} />
            <Route path="/plans/new/manual" element={<PlanEditorPage />} />
            <Route path="*" element={<p>Elsewhere</p>} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

afterEach(() => vi.restoreAllMocks())

describe('form drafts in the editors', () => {
  it('offers an unfinished routine on return and restores it', () => {
    const first = open('/routines/new')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
    type('Routine name', 'Leg day')
    type('Exercise name', 'Squat')
    first.unmount()

    open('/routines/new')
    expect(screen.getByLabelText('Routine name')).toHaveValue('')
    click('Restore')

    expect(screen.getByLabelText('Routine name')).toHaveValue('Leg day')
    expect(screen.getByLabelText('Exercise name')).toHaveValue('Squat')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  })

  it('keeps the offer when the form is left again untouched, and drops it when discarded', () => {
    const first = open('/routines/new')
    type('Routine name', 'Leg day')
    first.unmount()

    const second = open('/routines/new')
    second.unmount()

    const third = open('/routines/new')
    click('Discard')
    third.unmount()

    open('/routines/new')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  })

  it('drops the draft once the routine is saved or its changes are discarded', () => {
    const first = open('/routines/new')
    type('Routine name', 'Leg day')
    type('Exercise name', 'Squat')
    click('Save routine')
    expect(screen.getByText('Elsewhere')).toBeInTheDocument()
    first.unmount()

    const second = open('/routines/new')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
    type('Routine name', 'Arm day')
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }))
    second.unmount()

    open('/routines/new')
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull()
  })

  it('restores an unfinished plan and asks before cancelling it', () => {
    const first = open('/plans/new/manual')
    type('Plan name', 'My plan')
    type('Monday', 'library:full-body-a')
    first.unmount()

    open('/plans/new/manual')
    click('Restore')
    expect(screen.getByLabelText('Plan name')).toHaveValue('My plan')
    expect(screen.getByLabelText('Monday')).toHaveValue('library:full-body-a')

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }))
    expect(confirm).toHaveBeenCalled()
    expect(screen.getByLabelText('Plan name')).toHaveValue('My plan')
  })

  it('warns when the draft cannot be stored', () => {
    open('/routines/new')
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    type('Routine name', 'Leg day')
    expect(screen.getByRole('alert')).toHaveTextContent('could not keep a draft')
  })
})
