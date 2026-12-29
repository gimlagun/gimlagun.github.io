import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { PlansProvider } from '@/components/PlansProvider'
import { usePlans } from '@/hooks/usePlans'
import { createBlock, createExercise } from '@/lib/blockHelpers'
import { exerciseName } from '@/lib/exerciseRef'
import type { TrainingPlan } from '@/lib/plans'
import { loadPlans, savePlans } from '@/lib/plans'
import { catalogExerciseRef, loadRoutines, saveRoutines } from '@/lib/routines'
import { PlanSchedule } from './PlanSchedule'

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

const plan = (status: TrainingPlan['status']): TrainingPlan => ({
  id: 'base',
  name: 'Base',
  description: '',
  startDate: '2026-01-05',
  days: [{ weekday: 1, routineId: 'legs' }],
  status,
  generator: null,
  createdAt: stamp,
  updatedAt: stamp,
})

function show(status: TrainingPlan['status']) {
  saveRoutines([legs()])
  render(
    <MemoryRouter>
      <RoutinesProvider>
        <PlansProvider>
          <PlanSchedule plan={plan(status)} sessions={[]} today="2026-01-07" />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: /Monday/ }))
}

const stored = () => {
  const block = loadRoutines()[0]?.blocks[0]
  const exercise = block ? block.exercises[0] : undefined
  return exercise ? exerciseName(exercise.ref, 'en') : ''
}

describe('PlanSchedule swap', () => {
  it('has no steppers or removal in the rows of a saved plan', () => {
    show('active')
    fireEvent.click(document.querySelector('article button[aria-expanded]') as HTMLElement)

    expect(screen.queryByRole('button', { name: /^More: / })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove exercise' })).not.toBeInTheDocument()
  })

  it('links edit back to the plan day', () => {
    show('active')
    expect(screen.getByRole('link', { name: 'Edit' }).getAttribute('href')).toBe(
      '/routines/legs/edit?plan=base&weekday=1',
    )
  })

  it('swaps an exercise in the stored routine and undoes it', () => {
    show('active')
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

  it('offers no swap on an archived plan', () => {
    show('archived')
    expect(screen.queryByRole('button', { name: /^Swap/ })).toBeNull()
  })
})

describe('PlanSchedule library routine', () => {
  function Live() {
    const current = usePlans().getPlan('base')
    return current ? <PlanSchedule plan={current} sessions={[]} today="2026-01-07" /> : null
  }

  it('is changed through a copy, which takes its place on every day of the plan', () => {
    saveRoutines([{ ...legs(), libraryRoutineId: 'full-body-a' }])
    savePlans([
      {
        ...plan('active'),
        days: [
          { weekday: 1, routineId: 'legs' },
          { weekday: 4, routineId: 'legs' },
        ],
      },
    ])
    render(
      <MemoryRouter>
        <RoutinesProvider>
          <PlansProvider>
            <Live />
          </PlansProvider>
        </RoutinesProvider>
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Monday/ }))
    expect(screen.queryByRole('button', { name: /^Swap/ })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Make a copy' }))

    const copy = loadRoutines()[1]
    expect(copy).toMatchObject({ name: 'Full body A 2', libraryRoutineId: null })
    expect(loadPlans()[0]?.days.map((day) => day.routineId)).toEqual([copy?.id, copy?.id])
    expect(screen.getByRole('status').textContent).toContain('Full body A 2 replaces Full body A')
    expect(screen.getAllByRole('button', { name: /^Swap/ }).length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument()
  })
})

describe('PlanSchedule move', () => {
  const arms = () => ({ ...legs(), id: 'arms', name: 'Arms' })

  function Live({ today }: { today: string }) {
    const { getPlan } = usePlans()
    const current = getPlan('base')
    return current ? <PlanSchedule plan={current} sessions={[]} today={today} /> : null
  }

  function showMove(
    status: TrainingPlan['status'],
    days: TrainingPlan['days'],
    extra: Partial<TrainingPlan> = {},
    today = '2026-01-07',
  ) {
    saveRoutines([legs(), arms()])
    savePlans([{ ...plan(status), days, ...extra }])
    render(
      <MemoryRouter>
        <RoutinesProvider>
          <PlansProvider>
            <Live today={today} />
          </PlansProvider>
        </RoutinesProvider>
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { name: /Monday/ }))
  }

  const pick = (label: string) =>
    fireEvent.change(screen.getByRole('combobox', { name: /Move to/ }), {
      target: { value: label },
    })
  const storedDays = () => loadPlans()[0]?.days

  it('moves to a rest day, keeps the generator and offers undo', () => {
    const generator: TrainingPlan['generator'] = {
      options: {
        goal: 'strength',
        sport: null,
        experience: 'intermediate',
        weekdays: [1],
        sessionMinutes: 60,
        equipment: [],
        easeOn: [],
      },
      seed: 1,
    }
    showMove('active', [{ weekday: 1, routineId: 'legs' }], { generator })
    pick('4')
    expect(storedDays()).toEqual([{ weekday: 4, routineId: 'legs' }])
    expect(loadPlans()[0]?.generator).toEqual(generator)
    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Legs now trains on Thursday, every week.')
    expect(screen.queryByRole('combobox')).toBeNull()

    fireEvent.click(within(status).getByRole('button', { name: 'Undo' }))
    expect(storedDays()).toEqual([{ weekday: 1, routineId: 'legs' }])
    expect(screen.queryByRole('status')).toBeNull()
    expect(document.activeElement).not.toBe(document.body)
  })

  it('trades places with a routine already on the day', () => {
    showMove('active', [
      { weekday: 1, routineId: 'legs' },
      { weekday: 3, routineId: 'arms' },
    ])
    const options = within(screen.getByRole('combobox', { name: /Move to/ })).getAllByRole('option')
    expect(options.map((option) => option.textContent)).toContain('Wednesday · Arms')
    pick('3')
    expect(storedDays()).toEqual([
      { weekday: 1, routineId: 'arms' },
      { weekday: 3, routineId: 'legs' },
    ])
    expect(screen.getByRole('status').textContent).toContain(
      'Legs and Arms have traded places, every week.',
    )
  })

  it('offers no control on archived plans or rest days', () => {
    showMove('archived', [{ weekday: 1, routineId: 'legs' }])
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('offers no control on a rest day', () => {
    showMove('active', [{ weekday: 1, routineId: 'legs' }])
    fireEvent.click(screen.getByRole('button', { name: /Tuesday/ }))
    expect(screen.getAllByRole('combobox')).toHaveLength(1)
  })

  it('keeps the old pattern for the weeks already past', () => {
    showMove('active', [{ weekday: 1, routineId: 'legs' }], {}, '2026-01-14')
    pick('4')
    const history = loadPlans()[0]?.dayHistory
    expect(history?.[0]?.days).toEqual([{ weekday: 1, routineId: 'legs' }])
  })
})
