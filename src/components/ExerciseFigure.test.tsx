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
})
