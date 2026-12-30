import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { materializeLibraryRoutine } from '@/data/defaultRoutines'
import { loadPlans } from '@/lib/plans'
import { updateProfile } from '@/lib/profile'
import { loadRoutines, saveRoutines, saveSessions, type Routine } from '@/lib/routines'
import { PlanAfterWorkout } from './PlanAfterWorkout'

const finishedAt = '2026-01-05T18:00:00.000Z'

/** The summary after a workout with a library routine, which the user has in the list. */
function finish(libraryId: string) {
  const made = materializeLibraryRoutine(libraryId, [], 'en')
  if (made?.kind !== 'new') {
    throw new Error('Expected the library routine')
  }
  const routine: Routine = {
    ...made.routine,
    libraryRoutineId: libraryId,
    id: 'done',
    createdAt: finishedAt,
    updatedAt: finishedAt,
  }
  saveRoutines([routine])
  saveSessions([
    {
      id: 's',
      routineId: 'done',
      routineName: routine.name,
      startedAt: finishedAt,
      finishedAt,
      durationSeconds: 600,
      prescription: [],
      items: [],
      notes: '',
    },
  ])
  render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <PlanAfterWorkout routine={routine} />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

describe('PlanAfterWorkout', () => {
  it('offers a ready-made plan with the routine, and follows it in one tap', () => {
    updateProfile({ experience: 'beginner' })
    finish('full-body-a')

    expect(screen.getByRole('heading', { name: 'Next time: Full body B?' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Follow Beginner full body' }))

    // The workout just done was the first of its sessions: its routine is not added again.
    expect(loadRoutines().map(({ libraryRoutineId }) => libraryRoutineId)).toEqual([
      'full-body-a',
      'full-body-b',
    ])
    expect(loadPlans()).toMatchObject([
      {
        name: 'Beginner full body',
        timesPerWeek: 2,
        routineIds: loadRoutines().map(({ id }) => id),
        generator: { custom: false },
      },
    ])
    expect(screen.getByRole('status')).toHaveTextContent('Next: Full body B')
  })

  it('offers no plan with exercises the user cannot do', () => {
    updateProfile({ equipment: ['bodyweight'] })
    finish('full-body-a')

    expect(screen.queryByRole('button', { name: /^Follow/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Make a plan' })).toBeInTheDocument()
  })
})
