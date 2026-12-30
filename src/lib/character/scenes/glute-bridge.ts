import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bridge, BRIDGE_FEET, headDown, lyingFoot, lyingSides } from '../poses'
import { authored } from '../scene'

const on = lyingSides((side) => lyingFoot(BRIDGE_FEET, side * 0.11))
const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(30, (t) => {
    const lift = ease(
      [
        [0.02, 0],
        [0.38, 1],
        [0.52, 1],
        [0.95, 0],
      ],
      t,
    )
    return bridge(on, lift).pose
  }),
}

export const scene = headDown(
  authored(movement, { camera: { yaw: 26, pitch: 14 }, still: 0.45, reps: 1 }),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'head' },
    { point: 'footL' },
    { point: 'footR' },
  ],
  holds: [],
}
