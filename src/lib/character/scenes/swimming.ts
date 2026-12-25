import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { dense, prone, PRONE_NECK } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// Front crawl: an arm pulls under the body while the other comes back over it.
const DEPTH = 0.62
/** The stroke of one arm in eight even steps: reach, pull under the body, out by the hip, over the
 * water. Metres forward of the neck, out from the middle and up. */
const HAND: V3[] = [
  [0.53, 0.17, 0.0],
  [0.39, 0.2, -0.35],
  [-0.0, 0.21, -0.48],
  [-0.33, 0.27, -0.3],
  [-0.43, 0.32, -0.02],
  [-0.23, 0.39, 0.24],
  [0.13, 0.34, 0.3],
  [0.43, 0.24, 0.18],
]
/** Where the elbow points in those steps, in the same directions. */
const ELBOW: V3[] = [
  [0.2, 0.9, 0.3],
  [0.2, 1.0, 0.2],
  [-0.1, 1.0, 0.0],
  [-0.3, 1.0, 0.3],
  [-0.4, 1.0, 0.8],
  [-0.3, 0.6, 1.0],
  [0.0, 0.7, 1.1],
  [0.3, 1.0, 0.8],
]
/** A smooth closed curve through evenly spaced points. */
function along(points: V3[], t: number): V3 {
  const at = (t - Math.floor(t)) * points.length
  const step = Math.floor(at)
  const u = at - step
  const [a, b, c, d] = [-1, 0, 1, 2].map(
    (k) => points[(step + k + points.length) % points.length] as V3,
  ) as [V3, V3, V3, V3]
  const on = (i: 0 | 1 | 2) =>
    b[i] +
    0.5 * u * (c[i] - a[i]) +
    0.5 * u ** 2 * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) +
    0.5 * u ** 3 * (3 * b[i] - a[i] - 3 * c[i] + d[i])
  return [on(0), on(1), on(2)]
}
const hand = (t: number, side: 1 | -1): V3 => {
  const [forward, out, up] = along(HAND, t)
  return [PRONE_NECK[0] - forward, side * out, DEPTH + 0.04 + up]
}
const elbow = (t: number, side: 1 | -1): V3 => {
  const [forward, out, up] = along(ELBOW, t)
  return [-forward, side * out, up]
}
const movement: Movement = {
  keys: dense(24, (t) => {
    const phase = t * 2 * Math.PI
    const kick = 0.08 * Math.sin(3 * phase)
    const roll = -32 * Math.sin(phase)
    return {
      ...prone,
      hip: [0.05, 0, DEPTH],
      pelvis: { pitch: 90, twist: roll * 0.5 },
      chest: { pitch: 88, twist: roll },
      face: { pitch: 80, twist: roll * 0.3 },
      hands: { L: hand(t, -1), R: hand(t + 0.5, 1) },
      elbows: { L: elbow(t, -1), R: elbow(t + 0.5, 1) },
      feet: { L: [0.86, -0.08, DEPTH + kick], R: [0.86, 0.08, DEPTH - kick] },
    }
  }),
}

export const scene = authored(movement, { camera: { yaw: 24, pitch: 14 }, still: 0.2 })

export const checks: SceneChecks = {
  planted: [],
  holds: [],
}
