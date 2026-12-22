import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ExerciseFigure } from './ExerciseFigure'

describe('ExerciseFigure', () => {
  it('renders an accessible figure for a catalog exercise', () => {
    render(<ExerciseFigure catalogId="back-squat" label="Back squat" time={0.45} />)
    const figure = screen.getByRole('img', { name: 'Back squat' })
    expect(figure.tagName).toBe('svg')
    expect(figure.querySelectorAll('line').length).toBeGreaterThan(3)
  })

  it('draws the kettlebell for loaded exercises', () => {
    const { container } = render(
      <ExerciseFigure catalogId="turkish-get-up" label="Turkish get-up" time={0.3} />,
    )
    expect(container.querySelector('[data-part="kettlebell"]')).not.toBeNull()
  })

  it('renders nothing when the exercise has no animation', () => {
    const { container } = render(
      <ExerciseFigure catalogId="bench-press" label="Bench press" time={0} />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
