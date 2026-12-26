import { describe, expect, it } from 'vitest'
import { jumped, weightOf, type Jump, type Steps } from './jumps'
import { FPS } from './throws'

const FRAMES = 48
const [LEAVE, LAND] = [16, 26]
const foot = (y: number): Steps => [
  { f: 0, x: 0, y, z: 0, heel: 0, toward: 0 },
  { f: 11 },
  { f: LEAVE, heel: 50 },
  { f: LAND, x: -0.3, heel: 15 },
  { f: LAND + 3, heel: 0 },
  { f: 40 },
  { f: 47, x: 0 },
]
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [
      [0, 0.055],
      [LEAVE, -0.05],
      [LAND, -0.2],
      [36, -0.245],
    ],
    z: [
      [0, 0.95],
      [9, 0.75],
      [LEAVE, 1],
      [LAND, 0.95],
      [34, 0.75],
    ],
  },
  flights: [{ leave: LEAVE, land: LAND, L: [{ at: 0.5, up: 0.05 }], R: [{ at: 0.5, up: 0.05 }] }],
  L: foot(-0.11),
  R: foot(0.11),
  lean: [
    [0, 10],
    [LEAVE, 5],
    [34, 30],
  ],
  arms: [
    [0, 0],
    [9, -40],
    [LEAVE, 80],
    [34, 20],
  ],
}

describe('jumped', () => {
  const body = jumped(jump)
  const weightAt = (frame: number) => weightOf(body(frame / FRAMES))
  const inAir = Array.from({ length: LAND - LEAVE - 1 }, (_, i) => LEAVE + 1 + i)

  it('lets the weight fall as things do, whatever the limbs do', () => {
    for (const frame of inAir) {
      const [before, now, after] = [weightAt(frame - 1), weightAt(frame), weightAt(frame + 1)]
      const speedUp = (k: 0 | 2) => (before[k] - 2 * now[k] + after[k]) * FPS ** 2
      expect(speedUp(2)).toBeCloseTo(-9.81, 0)
      expect(speedUp(0)).toBeCloseTo(0, 0)
    }
  })

  it('takes off and lands without a sudden change of speed', () => {
    for (const frame of [LEAVE, LAND]) {
      const height = (step: number) => weightAt(frame + step)[2]
      const [before, after] = [height(0) - height(-0.01), height(0.01) - height(0)]
      expect(after / 0.01).toBeCloseTo(before / 0.01, 1)
    }
  })
})
