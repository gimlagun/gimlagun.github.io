import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseCatalogPicker } from './ExerciseCatalogPicker'

describe('ExerciseCatalogPicker', () => {
  it('previews the figure of the focused exercise', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.focus(screen.getByRole('button', { name: /back squat/i }))

    expect(screen.getByRole('img', { name: 'Back squat' })).toBeInTheDocument()
  })

  it('finds exercises by muscle and by sport', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    const search = screen.getByRole('searchbox', { name: /search exercises/i })

    fireEvent.change(search, { target: { value: 'glutes' } })
    expect(screen.getByRole('button', { name: /back squat/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /bench press/i })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'climbing' } })
    expect(screen.getByRole('button', { name: /pull-up/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /bench press/i })).not.toBeInTheDocument()
  })

  it('finds exercises by equipment', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    const search = screen.getByRole('searchbox', { name: /search exercises/i })
    fireEvent.change(search, { target: { value: 'pull-up bar' } })

    expect(screen.getByRole('button', { name: /pull-up/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /bench press/i })).not.toBeInTheDocument()
  })

  it('previews an alternative from the exercise details', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.focus(screen.getByRole('button', { name: /^bench press/i }))

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    fireEvent.click(within(alternatives).getByRole('button', { name: 'Dumbbell bench press' }))

    expect(screen.getByRole('img', { name: 'Dumbbell bench press' })).toBeInTheDocument()
  })
})
