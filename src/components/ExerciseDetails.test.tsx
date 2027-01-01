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
    expect(
      within(alternatives).getByRole('button', { name: 'Dumbbell bench press' }),
    ).toBeInTheDocument()
  })

  it('shows five alternatives, and the rest on request', () => {
    render(<ExerciseDetails exercise={catalogExercise('bench-press')} />)

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    const buttons = () => within(alternatives).getAllByRole('button')
    expect(buttons()).toHaveLength(6)
    expect(within(alternatives).queryByRole('button', { name: 'Push-up' })).toBeNull()

    fireEvent.click(within(alternatives).getByRole('button', { name: 'More' }))

    expect(within(alternatives).getByRole('button', { name: 'Push-up' })).toBeInTheDocument()
    expect(within(alternatives).queryByRole('button', { name: 'More' })).toBeNull()
    expect(buttons()[5]).toHaveFocus()
  })

  it('shows the technique as steps before the benefits, with the mistakes apart', () => {
    render(<ExerciseDetails exercise={catalogExercise('bench-press')} />)

    const [steps] = screen.getAllByRole('list')
    expect(steps?.tagName).toBe('OL')
    expect(within(steps as HTMLElement).getAllByRole('listitem')).toHaveLength(3)
    expect(
      steps?.compareDocumentPosition(screen.getByText('Benefits')) ===
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(true)
    expect(
      within(screen.getByRole('list', { name: 'Common mistakes' })).getAllByRole('listitem'),
    ).toHaveLength(2)
  })

  it('opens an alternative in place and goes back to the exercise', () => {
    render(<ExerciseDetails exercise={catalogExercise('bench-press')} />)

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    fireEvent.click(within(alternatives).getByRole('button', { name: 'Dumbbell bench press' }))

    expect(screen.getByText(/push two dumbbells up/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByText(/lower a barbell to the chest/i)).toBeInTheDocument()
    const backToAlternatives = screen.getByRole('group', { name: /alternatives/i })
    expect(
      within(backToAlternatives).getByRole('button', { name: 'Dumbbell bench press' }),
    ).toHaveFocus()
  })

  it('shows how well it trains every muscle, primary first', () => {
    render(<ExerciseDetails exercise={catalogExercise('bench-press')} />)

    const meters = screen.getAllByRole('meter')
    expect(meters.map((meter) => meter.getAttribute('aria-label'))).toEqual([
      'Chest',
      'Triceps',
      'Front delts',
    ])
    expect(meters.map((meter) => meter.getAttribute('aria-valuetext'))).toEqual([
      'Very high',
      'Medium',
      'Medium',
    ])
  })

  it('names the muscles of a stretch without scoring them', () => {
    render(<ExerciseDetails exercise={catalogExercise('neck-stretch')} />)

    expect(screen.queryByRole('meter')).not.toBeInTheDocument()
    expect(screen.getByText('Muscles involved')).toBeInTheDocument()
    expect(screen.getByText('Neck')).toBeInTheDocument()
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
