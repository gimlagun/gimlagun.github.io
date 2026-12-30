import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ExerciseFigure } from './ExerciseFigure'

describe('ExerciseFigure', () => {
  it('shows the character for a catalog exercise', () => {
    render(<ExerciseFigure catalogId="russian-twist" label="Russian twist" time={0.25} />)
    const figure = screen.getByRole('img', { name: 'Russian twist' })
    expect(figure).toHaveAttribute('data-figure', 'character')
    expect(figure.querySelector('[data-part="ball"]')).not.toBeNull()
  })

  it('renders nothing when the exercise has no animation', () => {
    const { container } = render(
      <ExerciseFigure catalogId="not-an-exercise" label="Unknown" time={0} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the other side as the mirror image, and stands still in a pause', () => {
    const paused = (side: 'left' | 'right', frozenAt: number) => (
      <ExerciseFigure
        catalogId="single-arm-dumbbell-row"
        label="Row"
        performance={{
          task: {
            kind: 'work',
            side,
            metric: 'reps',
            value: 8,
            sides: 'one',
            ends: 'user',
            inPosition: true,
          },
          startedAt: 0,
          frozenAt,
        }}
      />
    )
    const { rerender } = render(paused('left', 1000))
    const figure = screen.getByRole('img', { name: 'Row' })
    const arm = () => figure.querySelector('[data-part="dumbbellL"], path:last-of-type')
    const drawing = arm()?.getAttribute('d')
    expect(drawing).toBeTruthy()
    expect(figure.querySelector('g')).not.toHaveAttribute('transform')

    // The same second of the other side: the same drawing, turned round.
    rerender(paused('right', 1000))
    expect(arm()?.getAttribute('d')).toBe(drawing)
    expect(figure.querySelector('g')?.getAttribute('transform')).toContain('scale(-1 1)')
  })
})
