import { describe, expect, it } from 'vitest'
import { findExerciseAnimation, skeletonAt } from './exerciseAnimation'

function animation(id: string) {
  const found = findExerciseAnimation(id)
  if (!found) {
    throw new Error(`missing animation ${id}`)
  }
  return found
}

const between = (from: number, to: number, steps = 12) =>
  Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps)

describe('surf-pop-up', () => {
  const a = animation('surf-pop-up')

  it('starts lying face down, the hip, hands and feet near the floor', () => {
    const { hip, sides } = skeletonAt(a, 0)
    expect(hip[1]).toBeLessThan(0.2)
    for (const side of [sides.L, sides.R]) {
      expect(side.wrist[1]).toBeLessThan(0.12)
      expect(side.ankle[1]).toBeLessThan(0.12)
    }
  })

  it('keeps the hands planted while it pushes up', () => {
    const start = skeletonAt(a, 0).sides.L.wrist
    for (const t of between(0.06, 0.22)) {
      const { sides } = skeletonAt(a, t)
      expect(sides.L.wrist[1]).toBeLessThan(0.12)
      expect(Math.abs(sides.L.wrist[0] - start[0])).toBeLessThan(0.06)
    }
    expect(skeletonAt(a, 0.17).hip[1]).toBeGreaterThan(0.35)
  })

  it('carries both ankles off the floor while the feet travel under the body', () => {
    for (const t of between(0.21, 0.29)) {
      const { sides } = skeletonAt(a, t)
      expect(sides.L.ankle[1]).toBeGreaterThan(0.15)
      expect(sides.R.ankle[1]).toBeGreaterThan(0.15)
    }
  })

  it('holds a low split stance with both feet down and both knees bent', () => {
    for (const t of between(0.36, 0.55)) {
      const { hip, sides } = skeletonAt(a, t)
      expect(Math.abs(sides.L.ankle[0] - sides.R.ankle[0])).toBeGreaterThan(0.4)
      expect(hip[1]).toBeGreaterThan(0.5)
      expect(hip[1]).toBeLessThan(0.72)
      for (const side of [sides.L, sides.R]) {
        expect(side.ankle[1]).toBeCloseTo(0.09, 2)
        // A stance, not a lunge: neither knee gets near the floor.
        expect(side.knee[1]).toBeGreaterThan(0.25)
        const thigh = Math.hypot(side.knee[0] - hip[0], side.knee[1] - hip[1])
        const shin = Math.hypot(side.ankle[0] - side.knee[0], side.ankle[1] - side.knee[1])
        const chord = Math.hypot(side.ankle[0] - hip[0], side.ankle[1] - hip[1])
        expect(chord).toBeLessThan((thigh + shin) * 0.93)
      }
    }
  })
})
