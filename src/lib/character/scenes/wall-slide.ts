import { ease } from '../keys'
import { backToWall, WALL_CHECKS } from '../raises'

// The forearms stay upright and slide straight up, so the hands come closer to each other over the head.
const up = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.42, 1],
      [0.52, 1],
      [0.97, 0],
    ],
    t,
  )

export const scene = backToWall((t) => [71 * up(t), 90], {
  camera: { yaw: 26, pitch: 8 },
  still: 0.47,
  reps: 1,
})

export const checks = WALL_CHECKS
