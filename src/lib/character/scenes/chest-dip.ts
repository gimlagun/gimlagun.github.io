import type { SceneChecks } from '../checks/types'
import { dipped, onParallelBars, onTheBars } from '../supports'

// The chest leans forward on the way down, the elbows go back and a little out, and the bent legs stay
// behind.
export const scene = onParallelBars(
  (t) => {
    const down = dipped(t)
    const chest = 12 + 24 * down
    return {
      bars: 0.95,
      wide: 0.25,
      upper: 90 - 88 * down,
      fore: 12 * down,
      elbow: 0.21 + 0.1 * down,
      chest,
      pelvis: chest - 4,
      face: chest * 0.5,
      legs: { thigh: -14, knee: 82 },
    }
  },
  { camera: { yaw: 32, pitch: 8 }, still: 0.6, reps: 1 },
)

export const checks: SceneChecks = onTheBars
