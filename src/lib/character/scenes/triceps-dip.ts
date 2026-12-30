import type { SceneChecks } from '../checks/types'
import { dipped, onParallelBars, onTheBars } from '../supports'

// The body stays upright and the elbows go straight back.
export const scene = onParallelBars(
  (t) => {
    const down = dipped(t)
    const chest = 1 + 6 * down
    return {
      bars: 1.15,
      wide: 0.24,
      upper: 90 - 88 * down,
      fore: 28 * down,
      chest,
      face: chest * 0.5,
      legs: { thigh: -3 - 5 * down, knee: 25 },
    }
  },
  { camera: { yaw: 32, pitch: 8 }, still: 0.6, reps: 1 },
)

export const checks: SceneChecks = onTheBars
