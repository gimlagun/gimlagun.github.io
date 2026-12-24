import { describe, expect, it } from 'vitest'
import { findExerciseAnimation, frontSkeletonAt, poseAt, skeletonAt } from './exerciseAnimation'
import { inclineSurface } from './exerciseAnimations/incline-walk'

function animation(id: string) {
  const found = findExerciseAnimation(id)
  if (!found) {
    throw new Error(`missing animation ${id}`)
  }
  return found
}

type P = [number, number]
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** Interior angle at b, in degrees. */
function angle(a: P, b: P, c: P) {
  const v1: P = [a[0] - b[0], a[1] - b[1]]
  const v2: P = [c[0] - b[0], c[1] - b[1]]
  const cos =
    (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]))
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}
const times = Array.from({ length: 49 }, (_, i) => i / 48)

describe('table-row', () => {
  const a = animation('table-row')
  it('keeps both hands on the near table edge and bends the elbows down and back', () => {
    for (const t of times) {
      const s = skeletonAt(a, t)
      for (const side of ['L', 'R'] as const) {
        expect(Math.abs(s.sides[side].wrist[0] - -0.2)).toBeLessThan(0.02)
        expect(Math.abs(s.sides[side].wrist[1] - 0.8)).toBeLessThan(0.02)
      }
    }
    const bottom = skeletonAt(a, 0)
    expect(angle(bottom.shoulders.R, bottom.sides.R.elbow, bottom.sides.R.wrist)).toBeGreaterThan(
      165,
    )
    const top = skeletonAt(a, 0.5)
    // Elbows end down and back, beside the ribs, not above the shoulders.
    expect(top.sides.R.elbow[1]).toBeLessThanOrEqual(top.shoulders.R[1] + 0.1)
    expect(top.sides.R.elbow[0]).toBeGreaterThan(top.shoulders.R[0])
    expect(top.shoulders.R[1]).toBeGreaterThan(bottom.shoulders.R[1] + 0.3)
    expect(Math.abs(top.shoulders.R[0] - -0.22)).toBeLessThan(0.1)
  })
})

describe('towel-floor-pulldown', () => {
  const a = animation('towel-floor-pulldown')
  it('plants the hands, slides the body and keeps the legs on the floor', () => {
    for (const t of times) {
      const s = skeletonAt(a, t)
      expect(s.sides.R.wrist[0]).toBeCloseTo(-0.55, 1)
      expect(s.sides.R.ankle[1]).toBeLessThan(0.12)
      expect(s.sides.R.knee[1]).toBeLessThan(0.16)
    }
    const start = skeletonAt(a, 0)
    const end = skeletonAt(a, 0.5)
    expect(start.hip[0] - end.hip[0]).toBeGreaterThan(0.4)
    expect(Math.abs(end.sides.R.wrist[0] - end.shoulders.R[0])).toBeLessThan(0.15)
    expect(end.sides.R.elbow[1]).toBeLessThan(0.28)
  })
})

describe('reverse-snow-angel', () => {
  const a = animation('reverse-snow-angel')
  it('sweeps both arms symmetrically', () => {
    for (const t of times) {
      const pose = poseAt(a, t)
      expect(pose.armAngle.L + pose.armAngle.R).toBeCloseTo(180, 5)
    }
    const hips = poseAt(a, 0.5)
    expect(hips.armAngle.L).toBeLessThan(110)
    expect(poseAt(a, 0).armAngle.L).toBeGreaterThan(240)
  })
})

describe('cossack-squat', () => {
  const a = animation('cossack-squat')
  const kneeAngle = (t: number, side: 'L' | 'R') => {
    const f = frontSkeletonAt(a, t)
    // The hip joints sit 0.11 m either side of the pelvis.
    const joint: P = [f.hip[0] + (side === 'L' ? 0.11 : -0.11), f.hip[1]]
    return angle(joint, f.sides[side].knee, f.sides[side].ankle)
  }
  it('stands with straight legs and keeps one leg straight while the other folds', () => {
    expect(kneeAngle(0, 'L')).toBeGreaterThan(165)
    expect(kneeAngle(0, 'R')).toBeGreaterThan(165)
    for (const t of [0.25, 0.3]) {
      expect(kneeAngle(t, 'R')).toBeGreaterThan(165)
      expect(kneeAngle(t, 'L')).toBeLessThan(70)
    }
    for (const t of [0.75, 0.8]) {
      expect(kneeAngle(t, 'L')).toBeGreaterThan(165)
      expect(kneeAngle(t, 'R')).toBeLessThan(70)
    }
  })
})

describe('hindu-push-up', () => {
  const a = animation('hindu-push-up')
  const joints = (t: number) => {
    const s = skeletonAt(a, t)
    const r = s.sides.R
    return {
      elbow: angle(s.shoulders.R, r.elbow, r.wrist),
      knee: angle(s.hip, r.knee, r.ankle),
      back: angle(s.shoulders.R, s.hip, r.knee),
      s,
    }
  }
  it('starts as an inverted V with straight arms and legs', () => {
    const { elbow, knee, s } = joints(0)
    expect(elbow).toBeGreaterThan(165)
    expect(knee).toBeGreaterThan(165)
    expect(s.hip[1]).toBeGreaterThan(s.shoulders.R[1] + 0.25)
    expect(s.hip[1]).toBeGreaterThan(0.7)
  })
  it('dives low then rises into upward dog with straight arms and low hips', () => {
    expect(joints(0.22).s.shoulders.R[1]).toBeLessThan(0.35)
    const up = joints(0.5)
    expect(up.elbow).toBeGreaterThan(160)
    expect(up.s.hip[1]).toBeLessThan(0.3)
    expect(up.s.shoulders.R[1]).toBeGreaterThan(0.5)
  })
  it('keeps the hands and feet planted', () => {
    const first = skeletonAt(a, 0).sides.R
    for (const t of times) {
      const r = skeletonAt(a, t).sides.R
      expect(dist(r.wrist, first.wrist)).toBeLessThan(0.02)
      expect(dist(r.ankle, first.ankle)).toBeLessThan(0.02)
    }
  })
})

describe('skater-jump', () => {
  const a = animation('skater-jump')
  const stance = (t: number, side: 'L' | 'R') => {
    const f = frontSkeletonAt(a, t)
    return {
      ankle: f.sides[side].ankle,
      knee: angle(f.hip, f.sides[side].knee, f.sides[side].ankle),
      f,
    }
  }
  it('lands on one foot with a soft knee and the free foot off the floor', () => {
    for (const [t, planted, free] of [
      [0, 'L', 'R'],
      [0.05, 'L', 'R'],
      [0.5, 'R', 'L'],
      [0.55, 'R', 'L'],
    ] as const) {
      const p = stance(t, planted)
      expect(p.ankle[1]).toBeLessThan(0.1)
      expect(p.knee).toBeGreaterThan(135)
      expect(p.knee).toBeLessThan(178)
      expect(stance(t, free).ankle[1]).toBeGreaterThan(0.15)
    }
  })
  it('is airborne only mid-leap', () => {
    for (const t of [0.25, 0.75]) {
      const f = frontSkeletonAt(a, t)
      expect(f.sides.L.ankle[1]).toBeGreaterThan(0.2)
      expect(f.sides.R.ankle[1]).toBeGreaterThan(0.2)
    }
  })
})

describe('shadow-boxing', () => {
  const a = animation('shadow-boxing')
  it('throws alternating punches horizontally at shoulder height and returns to the chin', () => {
    for (const [t, side] of [
      [0.1, 'L'],
      [0.32, 'R'],
      [0.55, 'L'],
      [0.77, 'R'],
    ] as const) {
      const s = skeletonAt(a, t)
      const hand = s.sides[side].wrist
      expect(Math.abs(hand[1] - s.shoulders[side][1])).toBeLessThan(0.05)
      expect(s.shoulders[side][0] - hand[0]).toBeGreaterThan(0.4)
      expect(angle(s.shoulders[side], s.sides[side].elbow, hand)).toBeGreaterThan(150)
    }
    for (const t of [0, 0.2, 0.42, 0.65, 0.87]) {
      const s = skeletonAt(a, t)
      for (const side of ['L', 'R'] as const) {
        expect(Math.abs(s.sides[side].wrist[1] - s.head[1])).toBeLessThan(0.2)
        expect(s.sides[side].wrist[1]).toBeLessThan(s.head[1] + 0.02)
        expect(s.shoulders[side][0] - s.sides[side].wrist[0]).toBeLessThan(0.35)
      }
    }
  })
})

describe('incline-walk', () => {
  const a = animation('incline-walk')
  it('puts every planted foot on the deck and the deck under the whole stride', () => {
    const pad = a.props?.find((p) => p.kind === 'bench')
    if (pad?.kind !== 'bench') {
      throw new Error('missing deck')
    }
    const left = pad.at[0] - (pad.length ?? 0.62)
    for (const t of [0, 0.25, 0.5, 0.75]) {
      const s = skeletonAt(a, t)
      for (const side of ['L', 'R'] as const) {
        const ankle = s.sides[side].ankle
        if (ankle[1] - 0.09 - inclineSurface(ankle[0]) < 0.05) {
          expect(Math.abs(ankle[1] - 0.09 - inclineSurface(ankle[0]))).toBeLessThan(0.01)
        }
        expect(ankle[0]).toBeGreaterThan(left + 0.1)
        expect(ankle[0]).toBeLessThan(pad.at[0] + 0.3 - 0.05)
      }
    }
    // At contact both feet are on the deck.
    for (const t of [0, 0.5]) {
      const s = skeletonAt(a, t)
      for (const side of ['L', 'R'] as const) {
        const ankle = s.sides[side].ankle
        expect(Math.abs(ankle[1] - 0.09 - inclineSurface(ankle[0]))).toBeLessThan(0.01)
      }
    }
  })
})

describe('bodyweight-triceps-extension', () => {
  const a = animation('bodyweight-triceps-extension')
  it('keeps one straight line from the head to the heels', () => {
    for (const t of times) {
      const s = skeletonAt(a, t)
      const r = s.sides.R
      expect(angle(s.hip, r.knee, r.ankle)).toBeGreaterThan(165)
      expect(angle(s.shoulder, s.hip, r.ankle)).toBeGreaterThan(165)
    }
  })
})
