import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { PlansProvider } from '@/components/PlansProvider'
import { usePlans } from '@/hooks/usePlans'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { exerciseName } from '@/lib/exerciseRef'
import { loadPlans, savePlans } from '@/lib/plans'
import { catalogExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import { testPlan } from '@/test/plans'
import { PlanRoutines } from './PlanRoutines'

const stamp = '2026-01-01T00:00:00.000Z'

const legs = () => ({
  id: 'legs',
  name: 'Legs',
  description: '',
  blocks: [
    createBlock(
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      {
        id: 'legs-block',
        exercises: [createExercise({ id: 'legs-ex', ref: catalogExerciseRef('goblet-squat') })],
      },
    ),
  ],
  libraryRoutineId: null,
  createdAt: stamp,
  updatedAt: stamp,
})

const arms = () => ({ ...legs(), id: 'arms', name: 'Arms' })
const plan = (routineIds = ['legs']) => testPlan({ id: 'base', name: 'Base', routineIds })

function Live({ current }: { current: boolean }) {
  const saved = usePlans().getPlan('base')
  return saved ? (
    <PlanRoutines plan={saved} current={current} sessions={[]} today="2026-01-07" />
  ) : null
}

function show({ current = true, routineIds = ['legs'] } = {}) {
  if (loadRoutines().length === 0) {
    saveRoutines([legs(), arms()])
  }
  savePlans([plan(routineIds)])
  render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <Live current={current} />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: /^1\. / }))
}

const stored = () => {
  const block = loadRoutines()[0]?.blocks[0]
  const exercise = block ? block.exercises[0] : undefined
  return exercise ? exerciseName(exercise.ref, 'en') : ''
}

describe('PlanRoutines swap', () => {
  it('has no steppers or removal in the rows of a saved plan', () => {
    show()
    fireEvent.click(document.querySelector('article button[aria-expanded]') as HTMLElement)

    expect(screen.queryByRole('button', { name: /^More: / })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove exercise' })).not.toBeInTheDocument()
  })

  it('links edit back to the plan', () => {
    show()
    expect(screen.getByRole('link', { name: 'Edit' }).getAttribute('href')).toBe(
      '/routines/legs/edit?plan=base',
    )
  })

  it('swaps an exercise in the stored routine and undoes it', () => {
    show()
    expect(stored()).toBe('Goblet squat')
    fireEvent.click(screen.getByRole('button', { name: /^Swap/ }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(
      within(dialog).getAllByRole('button', { name: /^Back squat/ })[0] as HTMLElement,
    )

    expect(stored()).toBe('Back squat')
    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Back squat replaces Goblet squat')

    fireEvent.click(within(status).getByRole('button', { name: 'Undo' }))
    expect(stored()).toBe('Goblet squat')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('offers no swap and no Start on a waiting plan', () => {
    show({ current: false })
    expect(screen.queryByRole('button', { name: /^Swap/ })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Start' })).toBeNull()
  })
})

describe('PlanRoutines library routine', () => {
  it('is changed through a copy, which takes its place in the plan', () => {
    saveRoutines([{ ...legs(), libraryRoutineId: 'full-body-a' }, arms()])
    show({ routineIds: ['legs', 'arms'] })
    expect(screen.queryByRole('button', { name: /^Swap/ })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Make a copy' }))

    const copy = loadRoutines()[2]
    expect(copy).toMatchObject({ name: 'Full body A 2', libraryRoutineId: null })
    expect(loadPlans()[0]).toMatchObject({
      routineIds: [copy?.id, 'arms'],
      replaced: { [copy?.id ?? '']: ['legs'] },
    })
    expect(screen.getByRole('status').textContent).toContain('Full body A 2 replaces Full body A')
    expect(screen.getAllByRole('button', { name: /^Swap/ }).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument()
  })
})

describe('PlanRoutines order', () => {
  it('moves a session up and down, and stays open', () => {
    show({ routineIds: ['legs', 'arms'] })
    expect(screen.getByRole('button', { name: 'Move Legs up' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Move Legs down' }))
    expect(loadPlans()[0]?.routineIds).toEqual(['arms', 'legs'])

    expect(screen.getByRole('button', { name: 'Move Legs down' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Legs up' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Move Legs up' }))
    expect(loadPlans()[0]?.routineIds).toEqual(['legs', 'arms'])
  })

  it('marks the next one', () => {
    show({ routineIds: ['legs', 'arms'] })
    expect(screen.getByRole('button', { name: /^1\. Legs.*Next/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^2\. Arms.*Next/ })).toBeNull()
  })
})
