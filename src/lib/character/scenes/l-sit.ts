import type { SceneChecks } from '../checks/types'
import { ease } from '../keys'
import { onParallelBars, onTheBars } from '../supports'

// The straight legs come up once and stay level with the hips for most of the loop, with two breaths.
export const scene = onParallelBars(
  (t) => {
    const up = ease(
      [
        [0.03, 0],
        [0.2, 1],
        [0.8, 1],
        [0.97, 0],
      ],
      t,
    )
    const breath = (1 - Math.cos(4 * Math.PI * t)) / 2
    return {
      bars: 1,
      wide: 0.23,
      upper: 90,
      chest: 2 + 3 * up - breath,
      pelvis: 2 - 6 * up,
      face: 2,
      pressed: 0.03 + 0.006 * breath,
      legs: { thigh: 4 + 86 * up, knee: 3, point: 78 },
    }
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.45, reach: [0.34, 0.34] },
)

export const checks: SceneChecks = onTheBars
