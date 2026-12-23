import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseCatalogPicker } from './ExerciseCatalogPicker'

describe('ExerciseCatalogPicker', () => {
  it('previews the figure of the focused exercise', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.focus(screen.getByRole('button', { name: /^back squat/i }))

    expect(screen.getByRole('img', { name: 'Back squat' })).toBeInTheDocument()
  })

  it('finds exercises by muscle and by sport', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    const search = screen.getByRole('searchbox', { name: /search exercises/i })

    fireEvent.change(search, { target: { value: 'glutes' } })
    expect(screen.getByRole('button', { name: /^back squat/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^bench press/i })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'climbing' } })
    expect(screen.getByRole('button', { name: /^pull-up/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^bench press/i })).not.toBeInTheDocument()
  })

  it('finds exercises by equipment', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    const search = screen.getByRole('searchbox', { name: /search exercises/i })
    fireEvent.change(search, { target: { value: 'pull-up bar' } })

    expect(screen.getByRole('button', { name: /^pull-up/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^bench press/i })).not.toBeInTheDocument()
  })

  it('combines several categories', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Chest' }))
    expect(screen.getByRole('button', { name: /^bench press/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^back squat/i })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Legs' }))
    expect(screen.getByRole('button', { name: /^bench press/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^back squat/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(screen.getByRole('button', { name: /^bench press/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^back squat/i })).toBeInTheDocument()
  })

  it('previews an alternative from the exercise details', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.focus(screen.getByRole('button', { name: /^bench press/i }))

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    fireEvent.click(within(alternatives).getByRole('button', { name: 'Dumbbell bench press' }))

    expect(screen.getByRole('img', { name: 'Dumbbell bench press' })).toBeInTheDocument()
  })

  it('opens the full details of an exercise and returns to the list', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'View details of Back squat' }))

    expect(screen.getByRole('heading', { name: 'Back squat' })).toBeInTheDocument()
    expect(screen.getByText('Instructions')).toBeInTheDocument()
    expect(screen.getByText(/feet shoulder-width/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByRole('searchbox', { name: /search exercises/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View details of Back squat' })).toHaveFocus()
  })

  it('selects the exercise from the details view', () => {
    const onSelect = vi.fn()
    const onClose = vi.fn()
    render(<ExerciseCatalogPicker open onClose={onClose} onSelect={onSelect} />)

    fireEvent.click(screen.getByRole('button', { name: 'View details of Back squat' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose exercise' }))

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'back-squat' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('goes back from the details with Escape before closing the dialog', () => {
    const onClose = vi.fn()
    render(<ExerciseCatalogPicker open onClose={onClose} onSelect={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'View details of Back squat' }))
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('searchbox', { name: /search exercises/i })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})
