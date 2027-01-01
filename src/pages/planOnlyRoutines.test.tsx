import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { notifyDataReplaced } from '@/lib/dataEvents'
import { loadPlans, plansUsingRoutine, savePlans, type TrainingPlan } from '@/lib/plans'
import { customExerciseRef, loadRoutines, saveRoutines, type Routine } from '@/lib/routines'
import { writeJson } from '@/lib/storage'
import { PlanDetailPage } from './PlanDetailPage'
import { PlanEditorPage } from './PlanEditorPage'
import { RoutineDetailPage } from './RoutineDetailPage'
import { RoutineEditorPage } from './RoutineEditorPage'
import { RoutinesPage } from './RoutinesPage'
import { testPlan } from '@/test/plans'
import { WorkoutPage } from './WorkoutPage'
import { answerQuestion } from '@/test/question'

const stamp = '2026-01-01T00:00:00.000Z'

const routine = (id: string, extra: Partial<Routine> = {}): Routine => ({
  id,
  name: `${id} day`,
  description: '',
  blocks: [
    createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      {
        id: `${id}-block`,
        exercises: [createExercise({ id: `${id}-ex`, ref: customExerciseRef('Squat') })],
      },
    ),
  ],
  libraryRoutineId: null,
  createdAt: stamp,
  updatedAt: stamp,
  ...extra,
})

const plan = (id: string, routineIds: string[], extra: Partial<TrainingPlan> = {}) =>
  testPlan({ id, name: id, routineIds, ...extra })

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/routines" element={<RoutinesPage />} />
            <Route path="/routines/:routineId" element={<RoutineDetailPage />} />
            <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
            <Route path="/plans" element={<p>Plan list</p>} />
            <Route path="/plans/:planId" element={<PlanDetailPage />} />
            <Route path="/plans/:planId/edit" element={<PlanEditorPage />} />
            <Route path="/workout/:routineId" element={<WorkoutPage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const ids = () => loadRoutines().map((item) => item.id)
const legs = () => loadRoutines().find((item) => item.id === 'legs')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 0, 8, 12))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('finds the plans that use a routine, waiting ones too', () => {
  const plans: TrainingPlan[] = [
    plan('a', ['legs']),
    plan('b', ['arms']),
    plan('c', ['legs'], { currentSince: null }),
  ]
  expect(plansUsingRoutine(plans, 'legs').map((item) => item.id)).toEqual(['a', 'c'])
})

describe('deleting a routine', () => {
  it('removes it at once when no plan uses it, until Undo', () => {
    saveRoutines([routine('legs'), routine('arms')])
    open('/routines/legs')
    click('Delete')

    expect(ids()).toEqual(['arms'])

    // Its own page opens the home, which offers to take it back.
    expect(screen.getByText('legs day deleted.')).toBeInTheDocument()
    click('Undo')
    expect(ids()).toEqual(['legs', 'arms'])
    expect(legs()).toEqual(routine('legs'))
  })

  it('only takes it off the list when a plan uses it, even a waiting one', () => {
    saveRoutines([routine('legs'), routine('arms')])
    savePlans([plan('old', ['legs'], { currentSince: null })])
    open('/routines')
    click('More options · legs day')
    click('Delete')

    expect(screen.getByText(/1 plan keeps using it/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'legs day' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'arms day' }).length).toBeGreaterThan(0)
    expect(legs()?.planOnly).toBe(true)
    expect(legs()?.updatedAt).not.toBe(stamp)

    click('Undo')
    expect(legs()?.planOnly).toBeUndefined()
    expect(screen.getAllByRole('link', { name: 'legs day' }).length).toBeGreaterThan(0)
  })

  it('keeps the plan showing it and starting it', async () => {
    saveRoutines([routine('legs', { planOnly: true })])
    savePlans([plan('base', ['legs'])])
    const view = open('/plans/base')
    expect(screen.queryByText('Routine missing')).toBeNull()
    expect(screen.getAllByText('legs day').length).toBeGreaterThan(0)
    const start = screen.getAllByRole('link', { name: /^Start legs day/ })[0]
    const href = start?.getAttribute('href') ?? ''
    expect(href).toBe('/workout/legs')
    view.unmount()

    open(href)
    expect(screen.queryByText('Routine not found')).toBeNull()
    expect(screen.getAllByText(/legs day/).length).toBeGreaterThan(0)
  })
})

describe('a routine kept only for a plan', () => {
  beforeEach(() => saveRoutines([routine('legs', { planOnly: true }), routine('arms')]))

  it('can be put back in the list', () => {
    savePlans([plan('base', ['legs'])])
    open('/routines/legs')
    expect(screen.getByText(/not in your list/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()

    click('Add to my routines')

    expect(screen.queryByText(/not in your list/)).toBeNull()
    expect(screen.getByText('Added to your routines.')).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(legs()).not.toHaveProperty('planOnly')
    expect(legs()?.updatedAt).not.toBe(stamp)
  })

  it('stays so when it is edited', () => {
    savePlans([plan('base', ['legs'])])
    open('/routines/legs/edit')
    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Heavy legs' } })
    click('Save routine')
    expect(legs()).toMatchObject({ name: 'Heavy legs', planOnly: true })
  })

  it('goes with the last plan that used it', () => {
    savePlans([plan('base', ['legs', 'arms'])])
    open('/plans/base')
    click('Delete plan')
    answerQuestion('Delete plan')

    expect(loadPlans()).toEqual([])
    // The other routine is the user's own, so it stays.
    expect(ids()).toEqual(['arms'])
  })

  it.each([stamp, null])('stays while another plan uses it, current since %s', (currentSince) => {
    savePlans([plan('base', ['legs']), plan('other', ['legs'], { currentSince })])
    open('/plans/base')
    click('Delete plan')
    answerQuestion('Delete plan')
    expect(ids()).toEqual(['legs', 'arms'])
  })

  it('stays when its plan is no longer used', () => {
    savePlans([plan('base', ['legs'])])
    open('/plans/base')
    click('Stop using')
    expect(ids()).toEqual(['legs', 'arms'])
  })

  it('stays in the plan editor until the user replaces it', () => {
    savePlans([plan('base', ['legs'])])
    const view = open('/plans/base/edit')
    expect(screen.getByText('1. legs day')).toBeInTheDocument()
    click('Save plan')
    expect(loadPlans()[0]?.routineIds).toEqual(['legs'])
    expect(ids()).toEqual(['legs', 'arms'])
    view.unmount()

    open('/plans/base/edit')
    fireEvent.change(screen.getByLabelText('Add a routine'), { target: { value: 'arms' } })
    click('Remove legs day')
    click('Save plan')
    expect(loadPlans()[0]?.routineIds).toEqual(['arms'])
    expect(ids()).toEqual(['arms'])
  })

  it('is kept by an edit while another plan uses it', () => {
    savePlans([plan('base', ['legs']), plan('other', ['legs'], { currentSince: null })])
    open('/plans/base/edit')
    fireEvent.change(screen.getByLabelText('Add a routine'), { target: { value: 'arms' } })
    click('Remove legs day')
    click('Save plan')
    expect(ids()).toEqual(['legs', 'arms'])
  })

  it('is restored by a plan draft, and offered only to the plan that has it', () => {
    savePlans([plan('base', ['legs']), plan('other', ['arms'])])
    const first = open('/plans/base/edit')
    fireEvent.change(screen.getByLabelText('Plan name'), { target: { value: 'Renamed' } })
    first.unmount()

    const second = open('/plans/base/edit')
    click('Restore')
    expect(screen.getByLabelText('Plan name')).toHaveValue('Renamed')
    expect(screen.getByText('1. legs day')).toBeInTheDocument()
    second.unmount()

    open('/plans/other/edit')
    expect(screen.getByText('1. arms day')).toBeInTheDocument()
    const add = within(screen.getByLabelText('Add a routine'))
    expect(add.queryByRole('option', { name: 'legs day' })).toBeNull()
  })

  it('survives a load or a reload where its plan is missing', () => {
    savePlans([plan('base', ['legs'])])
    const view = open('/routines')
    writeJson('plans', [{ id: 'base', broken: true }])
    act(() => notifyDataReplaced())
    expect(ids()).toEqual(['legs', 'arms'])
    view.unmount()

    writeJson('plans', [])
    open('/routines')
    // A later write saves the whole list, not only what is shown.
    click('More options · arms day')
    click('Delete')
    expect(ids()).toEqual(['legs'])
  })
})
