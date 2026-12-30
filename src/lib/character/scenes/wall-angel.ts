import { ease } from '../keys'
import { backToWall, WALL_CHECKS } from '../raises'

// Like a snow angel: from square elbows the arms open in a wide arc to a long V, and come back the same way.
const up = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.45, 1],
      [0.53, 1],
      [0.97, 0],
    ],
    t,
  )

export const scene = backToWall(
  (t) => {
    const share = up(t)
    return [60 * share, 90 - 28 * Math.sin(Math.min(1, share * 1.15) * 0.5 * Math.PI)]
  },
  { camera: { yaw: 26, pitch: 8 }, still: 0.49, reps: 1 },
)

export const checks = WALL_CHECKS
