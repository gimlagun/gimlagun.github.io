import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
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

  it('mounts only the rows around the viewport', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    const last = exerciseCatalog.at(-1)
    expect(last).toBeDefined()
    if (!last) {
      return
    }

    expect(screen.queryByText(last.name.en)).not.toBeInTheDocument()

    const list = screen.getByRole('list', { name: /exercise catalog/i })
    list.scrollTop = 1_000_000
    fireEvent.scroll(list)

    expect(screen.getByText(last.name.en)).toBeInTheDocument()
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

  it('sweeps to the next and previous exercise details', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    // jsdom has no PointerEvent, so fireEvent.pointerDown would drop the coordinates.
    const fire = (panel: Element, type: string, clientX: number, clientY: number) => {
      const event = new Event(type, { bubbles: true })
      Object.assign(event, { clientX, clientY, pointerId: 1 })
      fireEvent(panel, event)
    }

    // jsdom has no TransitionEvent either, so propertyName needs the same treatment.
    const settle = (panel: Element) => {
      const event = new Event('transitionend', { bubbles: true })
      Object.assign(event, { propertyName: 'transform' })
      fireEvent(panel, event)
    }

    fireEvent.click(screen.getByRole('button', { name: 'View details of Bench press' }))

    // Dragging left follows the finger and reveals the next exercise.
    let panel = screen.getByText(/barbell press from a flat bench/i)
    fire(panel, 'pointerdown', 300, 100)
    fire(panel, 'pointermove', 200, 104)
    expect(screen.getByText(/inclined barbell press/i)).toBeInTheDocument()
    fire(panel, 'pointerup', 200, 104)
    settle(panel)
    expect(screen.getByRole('heading', { name: 'Incline bench press' })).toBeInTheDocument()

    // Dragging right goes back to the previous one.
    panel = screen.getByText(/inclined barbell press/i)
    fire(panel, 'pointerdown', 200, 100)
    fire(panel, 'pointermove', 300, 104)
    fire(panel, 'pointerup', 300, 104)
    settle(panel)
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument()

    // A short drag snaps back...
    panel = screen.getByText(/barbell press from a flat bench/i)
    fire(panel, 'pointerdown', 300, 100)
    fire(panel, 'pointermove', 280, 100)
    fire(panel, 'pointerup', 280, 100)
    settle(panel)
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument()

    // ...and so does a mostly vertical drag, which is a scroll instead.
    fire(panel, 'pointerdown', 300, 100)
    fire(panel, 'pointermove', 310, 300)
    expect(screen.queryByText(/inclined barbell press/i)).not.toBeInTheDocument()
    fire(panel, 'pointerup', 310, 300)
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument()
  })
})
