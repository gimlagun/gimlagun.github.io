import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ExerciseFigure } from './ExerciseFigure'
import { findExerciseAnimation, skeletonAt } from '@/lib/exerciseAnimation'

describe('ExerciseFigure', () => {
  it('renders an accessible figure for a catalog exercise', () => {
    render(<ExerciseFigure catalogId="back-squat" label="Back squat" time={0.45} />)
    const figure = screen.getByRole('img', { name: 'Back squat' })
    expect(figure.tagName).toBe('svg')
    expect(figure.querySelectorAll('path, line').length).toBeGreaterThan(3)
  })

  it('draws the kettlebell for loaded exercises', () => {
    const { container } = render(
      <ExerciseFigure catalogId="kettlebell-swing" label="Kettlebell swing" time={0.3} />,
    )
    expect(container.querySelector('[data-part="kettlebell"]')).not.toBeNull()
  })

  it('shows the character only for the exercises that have a scene', () => {
    const twist = render(
      <ExerciseFigure catalogId="russian-twist" label="Russian twist" time={0.25} />,
    )
    const figure = twist.getByRole('img', { name: 'Russian twist' })
    expect(figure).toHaveAttribute('data-figure', 'character')
    expect(figure.querySelector('[data-part="ball"]')).not.toBeNull()

    const squat = render(<ExerciseFigure catalogId="back-squat" label="Back squat" time={0.25} />)
    expect(squat.getByRole('img', { name: 'Back squat' })).not.toHaveAttribute('data-figure')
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

  it.each(['t-bar-row', 'landmine-press'])('anchors the bar on the floor for %s', (catalogId) => {
    const { container } = render(
      <ExerciseFigure catalogId={catalogId} label={catalogId} time={0.5} />,
    )
    expect(container.querySelector('[data-part="anchored-bar"]')).not.toBeNull()
    expect(container.querySelector('[data-part="barbell"]')).toBeNull()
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

  it('draws the box, jump rope, medicine ball and cable bar end', () => {
    const box = render(<ExerciseFigure catalogId="box-jump" label="Box jump" time={0.55} />)
    expect(box.container.querySelector('[data-part="box"]')).not.toBeNull()

    const rope = render(<ExerciseFigure catalogId="jump-rope" label="Jump rope" time={0.3} />)
    expect(rope.container.querySelector('[data-part="jump-rope"]')).not.toBeNull()

    const ball = render(<ExerciseFigure catalogId="wall-ball" label="Wall ball" time={0.3} />)
    expect(ball.container.querySelector('[data-part="medicine-ball"]')).not.toBeNull()

    const bar = render(<ExerciseFigure catalogId="lat-pulldown" label="Lat pulldown" time={0.3} />)
    expect(bar.container.querySelector('[data-part="bar-end"]')).not.toBeNull()
    expect(bar.container.querySelector('[data-part="lat-pulldown"]')).not.toBeNull()

    const bars = render(<ExerciseFigure catalogId="chest-dip" label="Chest dip" time={0.3} />)
    expect(bars.container.querySelector('[data-part="parallel-bars"]')).not.toBeNull()

    const cable = render(<ExerciseFigure catalogId="cable-fly" label="Cable fly" time={0.3} />)
    expect(cable.container.querySelector('[data-part="cable"]')).not.toBeNull()

    const rower = render(<ExerciseFigure catalogId="rowing" label="Rowing" time={0.3} />)
    expect(rower.container.querySelector('[data-part="rower"]')).not.toBeNull()

    const bike = render(<ExerciseFigure catalogId="cycling" label="Cycling" time={0.3} />)
    expect(bike.container.querySelector('[data-part="bike"]')).not.toBeNull()
    expect(bike.container.querySelectorAll('[data-part="crank"]')).toHaveLength(2)

    const wheel = render(
      <ExerciseFigure catalogId="ab-wheel-rollout" label="Ab wheel rollout" time={0.3} />,
    )
    expect(wheel.container.querySelector('[data-part="ab-wheel"]')).not.toBeNull()

    const press = render(<ExerciseFigure catalogId="leg-press" label="Leg press" time={0.3} />)
    expect(press.container.querySelector('[data-part="leg-press"]')).not.toBeNull()
    expect(press.container.querySelector('[data-part="leg-press-platform"]')).not.toBeNull()

    const stairs = render(
      <ExerciseFigure catalogId="stair-climbing" label="Stair climbing" time={0.2} />,
    )
    expect(stairs.container.querySelector('[data-part="stairs"]')).not.toBeNull()

    const preacher = render(
      <ExerciseFigure catalogId="preacher-curl" label="Preacher curl" time={0.2} />,
    )
    expect(preacher.container.querySelector('[data-part="preacher-bench"]')).not.toBeNull()
  })

  it('draws the wall for wall exercises', () => {
    const handstand = render(
      <ExerciseFigure catalogId="handstand-hold" label="Handstand hold" time={0.2} />,
    )
    expect(handstand.container.querySelector('[data-part="wall"]')).not.toBeNull()
  })

  it('tilts the bench for the incline press', () => {
    const flat = render(<ExerciseFigure catalogId="bench-press" label="Bench press" time={0} />)
    const incline = render(
      <ExerciseFigure catalogId="incline-bench-press" label="Incline bench press" time={0} />,
    )
    expect(
      flat.container.querySelector('[data-part="bench"] rect')?.getAttribute('transform'),
    ).not.toContain('rotate(30')
    expect(
      incline.container.querySelector('[data-part="bench"] rect')?.getAttribute('transform'),
    ).toContain('rotate(30')
  })

  it('closes the hands into fists while holding a weight and opens them when free', () => {
    const curl = render(<ExerciseFigure catalogId="barbell-curl" label="Barbell curl" time={0.3} />)
    expect(curl.container.querySelector('[data-part="hand"][data-shape="fist"]')).not.toBeNull()

    const stretch = render(
      <ExerciseFigure catalogId="wrist-stretch" label="Wrist stretch" time={0.3} />,
    )
    expect(stretch.container.querySelector('[data-part="hand"][data-shape="open"]')).not.toBeNull()
  })

  it('renders nothing when the exercise has no animation', () => {
    const { container } = render(
      <ExerciseFigure catalogId="not-an-exercise" label="Unknown" time={0} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('ties an anchored band to the hands or to the near foot', () => {
    const lines = (catalogId: string) => {
      const { container } = render(
        <ExerciseFigure catalogId={catalogId} label={catalogId} time={0.3} />,
      )
      expect(container.querySelector('[data-part="band-anchor"]')).not.toBeNull()
      return container.querySelectorAll('[data-part="band"] line').length
    }
    expect(lines('band-lat-pulldown')).toBe(2)
    expect(lines('band-assisted-pull-up')).toBe(1)
  })

  it('runs the good morning band from the feet to the shoulders', () => {
    const { container } = render(
      <ExerciseFigure catalogId="good-morning" label="Band good morning" time={0} />,
    )
    const bands = container.querySelectorAll('[data-part="band"] line')
    expect(bands.length).toBe(2)
    const { shoulders } = skeletonAt(findExerciseAnimation('good-morning')!, 0)
    expect(Number(bands[1]?.getAttribute('y2'))).toBeCloseTo(-shoulders.L[1])
  })

  it('mounts the pull-up bar on the near hand for the one-arm row', () => {
    const { container } = render(
      <ExerciseFigure catalogId="one-arm-inverted-row" label="One-arm inverted row" time={0} />,
    )
    const grip = container.querySelector('[data-part="pullup-bar"] circle')
    const { sides } = skeletonAt(findExerciseAnimation('one-arm-inverted-row')!, 0)
    expect(Number(grip?.getAttribute('cx'))).toBeCloseTo(sides.L.wrist[0])
    expect(Number(grip?.getAttribute('cy'))).toBeCloseTo(-sides.L.wrist[1])
  })

  it('draws the front-view pull-up bar only for hands pinned to it', () => {
    const archer = render(
      <ExerciseFigure catalogId="archer-pull-up" label="Archer pull-up" time={0.25} />,
    )
    expect(archer.container.querySelector('[data-part="pullup-bar"]')).not.toBeNull()

    const wiper = render(
      <ExerciseFigure catalogId="hanging-windshield-wiper" label="Windshield wiper" time={0.25} />,
    )
    expect(wiper.container.querySelector('[data-part="pullup-bar"]')).toBeNull()
  })
})
