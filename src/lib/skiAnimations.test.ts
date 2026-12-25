import { describe, expect, it } from 'vitest'
import { findExerciseAnimation, frontSkeletonAt, poseAt, skeletonAt } from './exerciseAnimation'

function animation(id: string) {
  const found = findExerciseAnimation(id)
  if (!found) {
    throw new Error(`missing animation ${id}`)
  }
  return found
}

const times = Array.from({ length: 49 }, (_, i) => i / 48)

describe('line-hop', () => {
  it('keeps the feet together from one side of the line to the other', () => {
    const a = animation('line-hop')
    for (const t of times) {
      const { L, R } = frontSkeletonAt(a, t).sides
      expect(L.ankle[0] - R.ankle[0]).toBeCloseTo(0.16, 2)
      expect(L.ankle[1]).toBeCloseTo(R.ankle[1], 2)
    }
    expect(frontSkeletonAt(a, 0).sides.R.ankle[0]).toBeGreaterThan(0)
    expect(frontSkeletonAt(a, 0.5).sides.L.ankle[0]).toBeLessThan(0)
  })
})

describe('tuck-hold', () => {
  it('holds the chest low over planted feet, the hands ahead of the head', () => {
    const a = animation('tuck-hold')
    for (const t of [0.25, 0.5, 0.75]) {
      const { hip, head, sides } = skeletonAt(a, t)
      expect(hip[1]).toBeLessThan(0.6)
      expect(head[1]).toBeLessThan(1)
      expect(sides.L.wrist[0]).toBeLessThan(head[0])
      expect(sides.L.ankle[1]).toBeCloseTo(0.09, 2)
    }
  })
})

describe('jump-turn', () => {
  it('turns round only in the air, and lands facing each way with bent knees', () => {
    const a = animation('jump-turn')
    for (let frame = 0; frame <= a.frames; frame += 1) {
      const t = frame / a.frames
      if (Math.abs(poseAt(a, t).legBend) < 1) {
        expect(skeletonAt(a, t).sides.L.ankle[1]).toBeGreaterThan(0.3)
      }
    }
    for (const [t, facing] of [
      [0.32, 1],
      [0.82, -1],
    ] as const) {
      const { hip, sides } = skeletonAt(a, t)
      expect(hip[1]).toBeLessThan(0.65)
      expect((sides.L.footTip[0] - sides.L.ankle[0]) * facing).toBeGreaterThan(0.1)
      expect((sides.L.knee[0] - sides.L.ankle[0]) * facing).toBeGreaterThan(0)
    }
  })
})

describe('reverse-nordic', () => {
  it('leans back in one line over still knees', () => {
    const a = animation('reverse-nordic')
    for (const t of times) {
      const { hip, head, sides } = skeletonAt(a, t)
      expect(Math.hypot(sides.L.knee[0], sides.L.knee[1] - 0.06)).toBeLessThan(0.03)
      const thigh = Math.atan2(hip[0] - sides.L.knee[0], hip[1] - sides.L.knee[1])
      const trunk = Math.atan2(head[0] - hip[0], head[1] - hip[1])
      expect(Math.abs(thigh - trunk)).toBeLessThan(0.08)
    }
    expect(skeletonAt(a, 0.6).head[0]).toBeGreaterThan(0.6)
  })
})
