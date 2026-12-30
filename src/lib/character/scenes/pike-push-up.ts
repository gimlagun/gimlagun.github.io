import { add, HIP, lerp, RAD, sub, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, onToes, type Pose } from '../poses'
import { authored } from '../scene'
import { ARM, both, LEG, plantedPressUp, repetition, SPINE, WRIST } from './push-up'

const WRISTS = -0.4
const foot = both((side) => onToes({ ball: [0.36, side * HIP, 0], toward: 0 }, 42))
const [ax, , az] = foot.L.ankle

/** The hips above two points at these distances. */
export function above(a: V3, fromA: number, b: V3, fromB: number): V3 {
  const [way, d] = [unit(sub(b, a)), Math.hypot(...sub(b, a))]
  const x = (fromA ** 2 - fromB ** 2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, fromA ** 2 - x * x))
  return add(add(a, way, x), [-way[2], 0, way[0]], h)
}

const ankle: V3 = [ax, 0, az]
const hands: V3 = [WRISTS, 0, WRIST]
/** Arms and back in one line at the top. At the bottom the head is just above the floor. */
const high = above(hands, ARM + SPINE - 0.004, ankle, LEG)
const top = add(hands, unit(sub(high, hands)), ARM - 0.004)
const bottom: V3 = [WRISTS + 0.035, 0, 0.33]

function pose(down: number): Pose {
  const neck = lerp(top, bottom, down)
  const hip = above(neck, SPINE, ankle, LEG)
  const chest = { pitch: 90 + Math.asin((hip[2] - neck[2]) / SPINE) / RAD }
  return {
    hip,
    pelvis: chest,
    chest,
    face: { pitch: chest.pitch - 15 },
    ...feet(foot),
    knees: [-1, 0, 0],
    hands: both((side) => [WRISTS, side * 0.25, WRIST]),
    elbows: both((side) => [1, side * 0.7, 0]),
  }
}

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => pose(repetition(t))),
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 10 }, still: 0.54, reps: 1 })

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }
