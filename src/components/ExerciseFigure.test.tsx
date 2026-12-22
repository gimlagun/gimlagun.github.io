import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ExerciseFigure } from './ExerciseFigure'
import { findExerciseAnimation, skeletonAt } from '../lib/exerciseAnimation'

describe('ExerciseFigure', () => {
  it('renders an accessible figure for a catalog exercise', () => {
    render(<ExerciseFigure catalogId="back-squat" label="Back squat" time={0.45} />)
    const figure = screen.getByRole('img', { name: 'Back squat' })
    expect(figure.tagName).toBe('svg')
    expect(figure.querySelectorAll('path, line').length).toBeGreaterThan(3)
  })

  it('draws the kettlebell for loaded exercises', () => {
    const { container } = render(
      <ExerciseFigure catalogId="turkish-get-up" label="Turkish get-up" time={0.3} />,
    )
    expect(container.querySelector('[data-part="kettlebell"]')).not.toBeNull()
  })

  it('turns the kettlebell to follow the forearm', () => {
    const animation = findExerciseAnimation('kettlebell-swing')
    if (!animation) {
      throw new Error('missing kettlebell swing animation')
    }
    const time = 0.45
    const { container } = render(
      <ExerciseFigure catalogId="kettlebell-swing" label="Kettlebell swing" time={time} />,
    )
    const group = container.querySelector('[data-part="kettlebell"]')
    const angle = Number(/rotate\(([-\d.]+)/.exec(group?.getAttribute('transform') ?? '')?.[1])
    expect(Number.isFinite(angle)).toBe(true)

    // The ball sits 0.17 below the hand before the group is rotated.
    const radians = (angle * Math.PI) / 180
    const ball: [number, number] = [-0.17 * Math.sin(radians), 0.17 * Math.cos(radians)]
    const { elbow, wrist } = skeletonAt(animation, time).sides.R
    const forearm: [number, number] = [wrist[0] - elbow[0], -(wrist[1] - elbow[1])]
    const cosine =
      (ball[0] * forearm[0] + ball[1] * forearm[1]) / (Math.hypot(...ball) * Math.hypot(...forearm))
    expect(cosine).toBeCloseTo(1, 5)
  })

  it('draws the barbell and the pull-up bar for their exercises', () => {
    const barbell = render(<ExerciseFigure catalogId="back-squat" label="Back squat" time={0.4} />)
    expect(barbell.container.querySelector('[data-part="barbell"]')).not.toBeNull()

    const bar = render(<ExerciseFigure catalogId="pull-up" label="Pull-up" time={0.4} />)
    expect(bar.container.querySelector('[data-part="pullup-bar"]')).not.toBeNull()
  })

  it('draws the dumbbell for dumbbell exercises', () => {
    const { container } = render(
      <ExerciseFigure catalogId="hammer-curl" label="Hammer curl" time={0.3} />,
    )
    expect(container.querySelectorAll('[data-part="dumbbell"]').length).toBe(2)
  })

  it('draws both dumbbells in the front view', () => {
    const { container } = render(
      <ExerciseFigure catalogId="lateral-raise" label="Lateral raise" time={0.5} />,
    )
    expect(container.querySelectorAll('[data-part="dumbbell"]').length).toBe(2)
  })

  it('draws the resistance band for band exercises', () => {
    const { container } = render(
      <ExerciseFigure catalogId="band-curl" label="Band bicep curl" time={0.3} />,
    )
    expect(container.querySelectorAll('[data-part="band"]').length).toBe(2)
  })

  it('renders nothing when the exercise has no animation', () => {
    const { container } = render(
      <ExerciseFigure catalogId="not-an-exercise" label="Unknown" time={0} />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
