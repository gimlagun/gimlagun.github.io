// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { findExerciseAnimation, skeletonAt } from './exerciseAnimation'

function animation(id: string) {
  const found = findExerciseAnimation(id)
  if (!found) {
    throw new Error(`missing animation ${id}`)
  }
  return found
}

const times = Array.from({ length: 49 }, (_, i) => i / 48)

describe('clamshell', () => {
  it('opens only the top knee while the feet stay together', () => {
    const a = animation('clamshell')
    const start = skeletonAt(a, 0).sides
    for (const t of times) {
      const { L, R } = skeletonAt(a, t).sides
      expect(Math.hypot(L.ankle[0] - R.ankle[0], L.ankle[1] - R.ankle[1])).toBeLessThan(0.01)
      expect(R.knee).toEqual(start.R.knee)
    }
    const open = skeletonAt(a, 0.45).sides
    expect(open.L.knee[1] - open.R.knee[1]).toBeGreaterThan(0.15)
  })
})

describe('plyometric-push-up', () => {
  it('lifts the hands off the floor with the feet planted', () => {
    const a = animation('plyometric-push-up')
    expect(skeletonAt(a, 0.36).sides.L.wrist[1]).toBeCloseTo(0.06, 2)
    expect(skeletonAt(a, 0.58).sides.L.wrist[1]).toBeGreaterThan(0.15)
    for (const t of times) {
      expect(skeletonAt(a, t).sides.L.ankle[1]).toBeCloseTo(0.19, 2)
    }
  })
})

describe('reverse-plank', () => {
  it('holds shoulders, hips and heels in one line over planted hands', () => {
    const a = animation('reverse-plank')
    const { shoulder, hip, sides } = skeletonAt(a, 0.5)
    const slope = (from: [number, number], to: [number, number]) =>
      Math.atan2(to[1] - from[1], to[0] - from[0])
    expect(Math.abs(slope(shoulder, hip) - slope(hip, sides.L.ankle))).toBeLessThan(0.05)
    for (const t of times) {
      expect(skeletonAt(a, t).sides.L.wrist[0]).toBeCloseTo(-0.336, 2)
    }
  })
})
