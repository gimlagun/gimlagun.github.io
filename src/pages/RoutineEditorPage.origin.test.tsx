import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { loadPlans, savePlans, type TrainingPlan } from '@/lib/plans'
import { customExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import type { Routine } from '@/lib/routines'
import { RoutineEditorPage } from './RoutineEditorPage'

const stamp = '2026-01-01T00:00:00.000Z'

const routine = (id: string): Routine => ({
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
})

const plan = (status: TrainingPlan['status'] = 'active'): TrainingPlan => ({
  id: 'base',
  name: 'Base',
  description: '',
  startDate: '2026-01-05',
  days: [
    { weekday: 1, routineId: 'legs' },
    { weekday: 3, routineId: 'legs' },
  ],
  status,
  generator: null,
  createdAt: stamp,
  updatedAt: stamp,
})

function open(search: string) {
  saveRoutines([routine('legs')])
  savePlans([plan()])

  return render(
    <MemoryRouter initialEntries={[`/routines/legs/edit${search}`]}>
      <RoutinesProvider>
        <PlansProvider>
          <Routes>
            <Route path="/routines" element={<p>Routine list</p>} />
            <Route path="/plans/:planId" element={<p>Plan page</p>} />
            <Route path="/routines/:routineId/edit" element={<RoutineEditorPage />} />
          </Routes>
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('editing a routine from a plan day', () => {
  it('returns to the plan on save and on cancel', () => {
    const view = open('?plan=base&weekday=1')
    fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))
    expect(screen.getByText('Plan page')).toBeTruthy()
    view.unmount()

    open('?plan=base&weekday=1')
    fireEvent.click(screen.getByRole('link', { name: 'Cancel' }))
    expect(screen.getByText('Plan page')).toBeTruthy()
  })

  it('saves a copy for one weekday and leaves the rest as they are', () => {
    open('?plan=base&weekday=3')
    fireEvent.change(screen.getByLabelText('Routine name'), { target: { value: 'Heavy legs' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save a copy for this day' }))

    expect(screen.getByText('Plan page')).toBeTruthy()
    const copy = loadRoutines().find((item) => item.name === 'Heavy legs')
    expect(copy).toBeDefined()
    expect(loadRoutines().find((item) => item.id === 'legs')?.name).toBe('legs day')
    expect(loadPlans()[0]?.days).toEqual([
      { weekday: 1, routineId: 'legs' },
      { weekday: 3, routineId: copy?.id },
    ])
  })

  it('ignores a plan or weekday that does not use the routine', () => {
    for (const search of ['?plan=missing&weekday=1', '?plan=base&weekday=2', '?plan=base']) {
      const view = open(search)
      expect(screen.getByRole('button', { name: 'Save as a new routine' })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Save routine' }))
      expect(screen.getByText('Routine list')).toBeTruthy()
      view.unmount()
    }
  })
})
