import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlanWeekStrip } from './PlanWeekStrip'
import { RoutinesProvider } from './RoutinesProvider'
import type { TrainingPlan } from '@/lib/plans'
import { createBlock, createExercise, createTarget } from '@/lib/blockHelpers'
import { customExerciseRef, saveRoutines, type Routine } from '@/lib/routines'

function routine(id: string, name: string): Routine {
  return {
    id,
    name,
    description: '',
    blocks: [
      createBlock(
        { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
        {
          id: `${id}-block`,
          exercises: [
            createExercise({
              id: `${id}-exercise`,
              ref: customExerciseRef('Squat'),
              targets: [createTarget({ value: 5 })],
            }),
          ],
        },
      ),
    ],
    libraryRoutineId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const pushDay = routine('routine-1', 'Push day')
const legDay = routine('routine-2', 'Leg day')

const plan: TrainingPlan = {
  id: 'plan-1',
  name: 'Upper / Lower',
  description: '',
  startDate: '2026-01-05',
  days: [
    { weekday: 1, routineId: pushDay.id },
    { weekday: 3, routineId: legDay.id },
  ],
  status: 'active',
  generator: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function renderStrip() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <RoutinesProvider>
        <PlanWeekStrip plan={plan} sessions={[]} today="2026-01-05" />
        <Routes>
          <Route path="/" element={null} />
          <Route path="/workout/:routineId" element={<p>Workout screen</p>} />
        </Routes>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('PlanWeekStrip', () => {
  it('lets the user start an upcoming planned day', () => {
    saveRoutines([pushDay, legDay])
    renderStrip()

    expect(screen.getByRole('link', { name: 'Start Leg day on Wed' })).toHaveAttribute(
      'href',
      '/workout/routine-2?plan=plan-1&week=1&weekday=3',
    )
  })

  it('starts any routine from the week', () => {
    saveRoutines([pushDay, legDay])
    renderStrip()

    fireEvent.change(screen.getByLabelText('Start another routine'), {
      target: { value: legDay.id },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))

    expect(screen.getByText('Workout screen')).toBeInTheDocument()
  })
})
