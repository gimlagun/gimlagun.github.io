import { HIP, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bothSides, type Pose } from '../poses'
import { authored } from '../scene'
import { lying } from './glute-bridge'

// The back stays down. First the far arm and the near leg go out to just above the floor, then the other
// two. The left side is the far one.
const [Z, NECK_X] = [0.115, -0.46]
const [THIGH, SHIN, ARM] = [0.4, 0.429, 0.537]

const arm = (side: 1 | -1, out: number): V3 => {
  const angle = 93 * out * RAD
  return [
    NECK_X - ARM * Math.sin(angle),
    side * (SHOULDER + 0.025 + 0.08 * out),
    Z + ARM * Math.cos(angle),
  ]
}
/** The thigh goes down while the knee straightens, so that the shin stays level. */
const foot = (side: 1 | -1, out: number): V3 => {
  const angle = 88 * out * RAD
  return [THIGH * Math.sin(angle) + SHIN, side * HIP, Z + THIGH * Math.cos(angle)]
}
const pose = (out: number): Pose => ({
  hip: [0, 0, Z],
  pelvis: lying,
  chest: lying,
  face: { yaw: 180, pitch: -80 },
  hands: { L: arm(1, out), R: arm(-1, 0) },
  elbows: { L: [1, 0.5, 0], R: [1, -0.5, 0] },
  feet: { L: foot(1, 0), R: foot(-1, out) },
  toes: { L: [0.35, 0, 1], R: [0.35, 0, 1] },
  instep: [-1, 0, 0.35],
  knees: [-0.3, 0, 1],
})
const movement: Movement = {
  keys: dense(
    30,
    (t) =>
      pose(
        ease(
          [
            [0.02, 0],
            [0.23, 1],
            [0.27, 1],
            [0.48, 0],
          ],
          t,
        ),
      ),
    0.5,
  ),
}

export const scene = authored(bothSides(movement, 180), {
  camera: { yaw: 26, pitch: 28 },
  still: 0.25,
})

export const checks: SceneChecks = { planted: [{ point: 'hip' }, { point: 'back' }], holds: [] }
