import { SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Reach } from '../overhead'
import { flat, feet, kneesOver, stance } from '../poses'
import { armAlong, armsOf, type Arm } from '../raises'
import { authored, heldDuring, type Part } from '../scene'
import { alive, stretched } from '../stretches'

// The left arm lies across the chest just below the shoulder. The right hand pulls it closer from above the
// elbow, and neither the shoulder nor the chest comes along.
const both = stance({ width: 0.24, toesOut: 8 })
const on = { L: flat(both.L), R: flat(both.R) }
const hip: V3 = [-0.01, 0, 0.908]
const mix = (from: Reach, to: Reach, u: number): Reach => [
  from[0] + (to[0] - from[0]) * u,
  from[1] + (to[1] - from[1]) * u,
  from[2] + (to[2] - from[2]) * u,
]
/** A bone in this direction, forward, out and up. */
const bone = (long: number, [f, o, u]: Reach): Reach => {
  const size = Math.hypot(f, o, u) / long
  return [f / size, o / size, u / size]
}

const HOLD: Part = [0.36, 0.75]
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const pulled = alive(stretched(t), t, HOLD, 0.12)
      const upper = bone(0.28, mix([0.25, -0.1, -0.09], [0.235, -0.145, -0.045], pulled))
      const across = armAlong(
        upper,
        bone(0.26, mix([-0.02, -0.25, 0.08], [-0.05, -0.24, 0.08], pulled)),
      )
      // The hand lies on that arm from below, above the elbow.
      const hook: Arm = {
        hand: [0.8 * upper[0] + 0.035, -SHOULDER - 0.8 * upper[1], 0.8 * upper[2] - 0.065],
        elbow: [0.1, 0.5, -1],
      }
      return {
        hip,
        pelvis: {},
        chest: {},
        ...feet(on),
        knees: kneesOver(hip, {}, on),
        ...armsOf(across, hook),
      }
    }),
  },
  { camera: { yaw: 70, pitch: 8 }, still: 0.5, shows: 'left', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'handR', on: 'upperL' }],
  holds: [],
  touching: [{ parts: ['handR', 'upperL'], upTo: 5 }],
}
