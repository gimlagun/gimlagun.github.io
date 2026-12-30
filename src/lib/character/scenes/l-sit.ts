import type { SceneChecks } from '../checks/types'
import { heldDuring } from '../scene'
import { breathing, heldUp, onParallelBars, onTheBars } from '../supports'

// The straight legs come up once and stay level with the hips for most of the loop, with two breaths.
export const scene = onParallelBars(
  (t) => {
    const [up, breath] = [heldUp(t), breathing(t)]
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
  {
    camera: { yaw: 32, pitch: 9 },
    still: 0.45,
    parts: heldDuring([0.25, 0.75], 4),
    reach: [0.34, 0.34],
  },
)

export const checks: SceneChecks = onTheBars
