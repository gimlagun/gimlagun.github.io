import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PlansProvider } from '@/components/PlansProvider'
import { RoutinesProvider } from '@/components/RoutinesProvider'
import { exerciseCatalogId } from '@/lib/exerciseRef'
import { loadPlans } from '@/lib/plans'
import { loadRoutines } from '@/lib/routines'
import { swapExerciseNumber } from '@/test/swapHelpers'
import { PlanGeneratorPage } from './PlanGeneratorPage'

function open(path = '/plans/generate') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <RoutinesProvider>
        <PlansProvider>
          <PlanGeneratorPage />
        </PlansProvider>
      </RoutinesProvider>
    </MemoryRouter>,
  )
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

function mondayExercises(): string {
  const button = screen.getByRole('button', { name: /^Monday/ })
  if (button.getAttribute('aria-expanded') === 'false') {
    fireEvent.click(button)
  }
  const item = button.closest('li')
  return item
    ? within(item)
        .getAllByRole('button', { name: /^Swap / })
        .map((swap) => swap.getAttribute('aria-label'))
        .join()
    : ''
}

afterEach(() => vi.restoreAllMocks())

describe('PlanGeneratorPage regenerating', () => {
  it('changes the exercises of a day on every press', () => {
    open()
    click('Build muscle')
    click('Generate plan')
    click('Build a custom plan instead')

    const seen = [mondayExercises()]
    for (let press = 0; press < 3; press += 1) {
      click('Regenerate this day')
      const next = mondayExercises()
      expect(next).not.toBe(seen.at(-1))
      seen.push(next)
    }
    expect(new Set(seen).size).toBeGreaterThan(2)
  })

  it('stays custom when the week is regenerated or the saved plan refreshed', () => {
    const first = open()
    click('Build muscle')
    click('Generate plan')
    click('Build a custom plan instead')
    click('Regenerate week')
    expect(screen.queryByRole('button', { name: 'Build a custom plan instead' })).toBeNull()

    fireEvent.change(screen.getByLabelText('Plan name'), { target: { value: 'My block' } })
    click('Regenerate week')
    expect(screen.getByLabelText('Plan name')).toHaveValue('My block')
    click('Save plan')
    const plan = loadPlans()[0]
    expect(plan?.generator?.custom).toBe(true)
    first.unmount()

    open(`/plans/generate?refresh=${plan?.id}`)
    expect(screen.getByLabelText('Plan name')).toHaveValue('My block')
    expect(screen.queryByRole('button', { name: 'Build a custom plan instead' })).toBeNull()
  })

  it('never reuses the routines of an earlier plan', () => {
    const first = open()
    click('Build muscle')
    click('Generate plan')
    click('Build a custom plan instead')
    click('Save plan')
    const before = loadRoutines()
    first.unmount()

    open()
    click('None')
    click('Generate plan')
    if (screen.queryByRole('button', { name: 'Build a custom plan instead' })) {
      click('Build a custom plan instead')
    }
    expect(screen.queryByText('Uses your existing routine')).toBeNull()
    click('Save plan')

    const created = loadRoutines().slice(before.length)
    const names = loadRoutines().map((routine) => routine.name)
    expect(created.length).toBeGreaterThan(0)
    expect(new Set(names).size).toBe(names.length)
    const createdIds = created.map((routine) => routine.id)
    expect(loadPlans()[1]?.days.every((day) => createdIds.includes(day.routineId ?? ''))).toBe(true)
  })

  it('saves a swap in a renamed routine', () => {
    const first = open()
    click('Build muscle')
    click('Generate plan')
    click('Build a custom plan instead')
    click('Save plan')
    const before = loadRoutines().length
    first.unmount()

    open()
    click('Build muscle')
    click('Generate plan')
    click('Build a custom plan instead')
    mondayExercises()
    const alternative = swapExerciseNumber()

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    click('Change answers')
    expect(confirm).toHaveBeenCalled()

    click('Save plan')
    const ids = loadRoutines()
      .slice(before)
      .flatMap((routine) => routine.blocks.flatMap((block) => block.exercises))
      .map((exercise) => exerciseCatalogId(exercise.ref))
    expect(ids).toContain(alternative)
  })

  it('requires a start date', () => {
    open()
    click('Generate plan')
    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '' } })
    click('Save plan')

    expect(screen.getByRole('alert')).toHaveTextContent('Set a start date.')
    expect(loadPlans()).toHaveLength(0)
  })
})
