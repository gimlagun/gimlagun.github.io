import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import { ExerciseCatalogPicker } from './ExerciseCatalogPicker'

describe('ExerciseCatalogPicker measuring', () => {
  const heights = new WeakMap<Element, number>()
  const observed: Element[] = []

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight')
    observed.length = 0
  })

  function mockLayout(height: number) {
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get() {
        return heights.get(this) ?? (this instanceof HTMLUListElement ? height : 0)
      },
    })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(node: Element) {
          observed.push(node)
        }
        disconnect() {}
        unobserve() {}
      },
    )
  }

  it('measures a list that mounts after the picker was closed', () => {
    mockLayout(5000)
    const { rerender } = render(
      <ExerciseCatalogPicker open={false} onClose={vi.fn()} onSelect={vi.fn()} />,
    )
    rerender(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    // 5000 px shows far more rows than the 800 px fallback would.
    const rows = screen.getAllByRole('listitem').filter((row) => row.hasAttribute('aria-posinset'))
    expect(rows.length).toBeGreaterThan(Math.ceil(800 / 64) + 10)
    expect(observed).toContain(screen.getByRole('list', { name: /exercise catalog/i }))
  })

  it('returns to the same row from the details and measures the replaced list', () => {
    mockLayout(640)
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)
    const before = screen.getByRole('list', { name: /exercise catalog/i })
    before.scrollTop = 3000
    fireEvent.scroll(before)

    // jsdom has no layout: focusing a row scrolls its list, as a browser does.
    const focus = HTMLElement.prototype.focus
    vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (this: HTMLElement) {
      focus.call(this)
      const list = this.closest('ul')
      if (list) {
        list.scrollTop = 3000
      }
    })

    const row = screen.getAllByRole('button', { name: /^view details of/i })[12] as HTMLElement
    const name = row.getAttribute('aria-label') as string
    fireEvent.click(row)
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    const after = screen.getByRole('list', { name: /exercise catalog/i })
    expect(after).not.toBe(before)
    expect(observed).toContain(after)
    expect(after.scrollTop).toBe(3000)
    expect(screen.getByRole('button', { name })).toHaveFocus()
  })
})

describe('ExerciseCatalogPicker', () => {
  // The search itself (name, muscle, sport, equipment, category faceting) is
  // covered in exerciseSearch.test.ts; here one query is enough to prove the
  // search box is wired to it.
  it('offers the search text as a custom exercise when nothing matches', () => {
    const onClose = vi.fn()
    const onSelectCustom = vi.fn()
    render(
      <ExerciseCatalogPicker
        open
        onClose={onClose}
        onSelect={vi.fn()}
        onSelectCustom={onSelectCustom}
      />,
    )

    fireEvent.change(screen.getByRole('searchbox', { name: /search exercises/i }), {
      target: { value: 'zzzz ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Use "zzzz" as a custom exercise' }))

    expect(onSelectCustom).toHaveBeenCalledWith('zzzz')
    expect(onClose).toHaveBeenCalled()
  })

  it('filters the catalog from the search box', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.change(screen.getByRole('searchbox', { name: /search exercises/i }), {
      target: { value: 'glutes' },
    })

    expect(screen.getByRole('button', { name: /^back squat/i })).toBeInTheDocument()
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

  it('opens an alternative from the exercise details', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'View details of Bench press' }))

    const alternatives = screen.getByRole('group', { name: /alternatives/i })
    fireEvent.click(within(alternatives).getByRole('button', { name: 'Dumbbell bench press' }))

    expect(screen.getByRole('heading', { name: 'Dumbbell bench press' })).toBeInTheDocument()
  })

  it('opens the full details of an exercise and returns to the list', () => {
    render(<ExerciseCatalogPicker open onClose={vi.fn()} onSelect={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'View details of Back squat' }))

    expect(screen.getByRole('heading', { name: 'Back squat' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Back squat' })).toBeInTheDocument()
    expect(screen.getByText('Instructions')).toBeInTheDocument()
    expect(screen.getByText(/feet at shoulder width/i)).toBeInTheDocument()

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
    let panel = screen.getByText(/lower a barbell to the chest/i)
    fire(panel, 'pointerdown', 300, 100)
    fire(panel, 'pointermove', 200, 104)
    expect(screen.getByText(/barbell press on a bench tilted up/i)).toBeInTheDocument()
    fire(panel, 'pointerup', 200, 104)
    settle(panel)
    expect(screen.getByRole('heading', { name: 'Incline bench press' })).toBeInTheDocument()

    // Dragging right goes back to the previous one.
    panel = screen.getByText(/barbell press on a bench tilted up/i)
    fire(panel, 'pointerdown', 200, 100)
    fire(panel, 'pointermove', 300, 104)
    fire(panel, 'pointerup', 300, 104)
    settle(panel)
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument()

    // A short drag snaps back...
    panel = screen.getByText(/lower a barbell to the chest/i)
    fire(panel, 'pointerdown', 300, 100)
    fire(panel, 'pointermove', 280, 100)
    fire(panel, 'pointerup', 280, 100)
    settle(panel)
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument()

    // ...and so does a mostly vertical drag, which is a scroll instead.
    fire(panel, 'pointerdown', 300, 100)
    fire(panel, 'pointermove', 310, 300)
    expect(screen.queryByText(/barbell press on a bench tilted up/i)).not.toBeInTheDocument()
    fire(panel, 'pointerup', 310, 300)
    expect(screen.getByRole('heading', { name: 'Bench press' })).toBeInTheDocument()
  })
})
