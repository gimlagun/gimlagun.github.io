import { seatChecks, standingUp } from '../chairs'

// The chest leans over the feet before the hips leave the seat, and again on the way down.
export const scene = standingUp(
  [
    [0.02, 0],
    [0.17, 1],
    [0.42, 0],
    [0.52, 0],
    [0.82, 1],
    [0.97, 0],
  ],
  [
    [0.14, 1],
    [0.42, 0],
    [0.52, 0],
    [0.84, 1],
  ],
  { camera: { yaw: 32, pitch: 9 }, still: 0.24, reps: 1 },
)
export const checks = seatChecks(0.14, 0.84)
