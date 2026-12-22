import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { ExerciseDetails } from './ExerciseDetails'

function catalogExercise(id: string) {
  const exercise = exerciseCatalog.find((entry) => entry.id === id)
  if (!exercise) {
    throw new Error(`Missing catalog exercise: ${id}`)
  }
  return exercise
}

describe('ExerciseDetails', () => {
  it('lists the alternatives of a catalog exercise', () => {
    render(<ExerciseDetails exercise={catalogExercise('bench-press')} />)

    expect(screen.getByText('Equipment')).toBeInTheDocument()
    expect(screen.getByText('Bench')).toBeInTheDocument()

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    expect(within(alternatives).getByText('Dumbbell bench press')).toBeInTheDocument()
    expect(within(alternatives).getByText('Push-up')).toBeInTheDocument()
    expect(within(alternatives).queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows an emphasis bar for every worked muscle, primary first', () => {
    render(<ExerciseDetails exercise={catalogExercise('bench-press')} />)

    const meters = screen.getAllByRole('meter')
    expect(meters.map((meter) => meter.getAttribute('aria-label'))).toEqual([
      'Chest',
      'Triceps',
      'Front delts',
    ])
    expect(meters.map((meter) => meter.getAttribute('aria-valuenow'))).toEqual(['100', '70', '50'])
  })

  it('opens an alternative when the caller handles the selection', () => {
    const onSelect = vi.fn()
    render(
      <ExerciseDetails exercise={catalogExercise('bench-press')} onSelectExercise={onSelect} />,
    )

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    fireEvent.click(within(alternatives).getByRole('button', { name: 'Dumbbell bench press' }))

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'dumbbell-bench-press' }))
  })
})
