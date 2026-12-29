import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { alternativeExercises, exerciseCatalogById } from '@/data/exercises'
import { equipmentPresets } from '@/data/planTemplates'
import { swapFitsOptions, type GeneratorOptions } from '@/lib/planGenerator'
import { createExercise } from '@/lib/blockHelpers'
import { catalogExerciseRef } from '@/lib/routines'
import { ExerciseSwapPicker } from './ExerciseSwapPicker'

const options: GeneratorOptions = {
  goal: 'fitness',
  sport: null,
  experience: 'beginner',
  weekdays: [1, 3, 5],
  sessionMinutes: 45,
  equipment: [...equipmentPresets.home],
  easeOn: [],
}

function open() {
  const onSelect = vi.fn()
  render(
    <ExerciseSwapPicker
      exercise={createExercise({ ref: catalogExerciseRef('push-up') })}
      options={options}
      onClose={() => {}}
      onSelect={onSelect}
    />,
  )
  return { onSelect, dialog: screen.getByRole('dialog', { name: 'Swap Push-up' }) }
}

it('lists the fitting alternatives first and leaves out the current exercise', () => {
  const { dialog } = open()
  const current = exerciseCatalogById.get('push-up')
  if (!current) throw new Error('push-up expected')
  const fitting = alternativeExercises(current).filter((entry) =>
    swapFitsOptions(current, entry, options),
  )

  expect(fitting.length).toBeGreaterThan(0)
  expect(within(dialog).getAllByText('Suggested')).toHaveLength(fitting.length)
  expect(within(dialog).queryByRole('button', { name: 'View details of Push-up' })).toBeNull()
})

it('hides what does not fit the answers until asked', () => {
  const { dialog } = open()
  fireEvent.change(within(dialog).getByRole('searchbox'), { target: { value: 'Bench press' } })
  const details = { name: 'View details of Bench press' }
  expect(within(dialog).queryByRole('button', details)).toBeNull()

  fireEvent.click(within(dialog).getByRole('checkbox'))
  expect(within(dialog).getByRole('button', details)).toBeInTheDocument()
})

it('does not submit the surrounding form with Enter in the search', () => {
  const { dialog } = open()
  // fireEvent returns false when the default action was prevented.
  expect(fireEvent.keyDown(within(dialog).getByRole('searchbox'), { key: 'Enter' })).toBe(false)
})
