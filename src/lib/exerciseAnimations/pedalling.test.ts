import { describe, expect, it } from 'vitest'
import { findExerciseAnimation, MANNEQUIN, skeletonAt, type Vec2 } from '../exerciseAnimation'

const distance = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1])

describe.each(['cycling', 'assault-bike', 'bike-sprints'])('%s pedalling', (id) => {
  const animation = findExerciseAnimation(id)
  if (!animation) {
    throw new Error(`no animation for ${id}`)
  }
  const skeletons = Array.from({ length: animation.frames }, (_, frame) =>
    skeletonAt(animation, frame / animation.frames),
  )

  it('keeps the feet moving at an even pace', () => {
    const steps = skeletons.map((skeleton, index) => {
      const next = skeletons[(index + 1) % skeletons.length] ?? skeleton
      return distance(skeleton.sides.L.ankle, next.sides.L.ankle)
    })
    expect(Math.min(...steps)).toBeGreaterThan(Math.max(...steps) * 0.7)
  })

  it('leaves the knee slightly bent at the bottom of the stroke', () => {
    const reach = Math.max(...skeletons.map((s) => distance(s.hip, s.sides.L.ankle)))
    const { thigh, shin } = MANNEQUIN
    const cos = (thigh ** 2 + shin ** 2 - reach ** 2) / (2 * thigh * shin)
    const bend = 180 - (Math.acos(cos) * 180) / Math.PI
    expect(bend).toBeGreaterThan(20)
    expect(bend).toBeLessThan(45)
  })
})
