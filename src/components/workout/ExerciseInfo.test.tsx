import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ExerciseDetails } from './ExerciseInfo'
import { catalogExerciseRef, createExercise, customExerciseRef } from '@/lib/routines'

describe('ExerciseDetails', () => {
  it('reveals the catalog instructions with the details', () => {
    render(
      <ExerciseDetails exercise={createExercise({ ref: catalogExerciseRef('bench-press') })} />,
    )

    const instructions = screen.getByText('Instructions').parentElement
    expect(instructions).toHaveClass('hidden')

    fireEvent.click(screen.getByRole('button', { name: 'Details' }))

    expect(instructions).toHaveClass('block')
    expect(screen.getByText(/Lie with the eyes under the bar/)).toBeInTheDocument()
  })

  it('renders nothing without a catalog id, description or instructions', () => {
    const { container } = render(
      <ExerciseDetails exercise={createExercise({ ref: customExerciseRef('Custom') })} />,
    )

    expect(container).toBeEmptyDOMElement()
  })
})
