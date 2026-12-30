import { seatChecks, standingUp } from '../chairs'

// Up as fast as it goes with the feet on the floor, a moment tall, and down slowly.
export const scene = standingUp(
  [
    [0.02, 0],
    [0.12, 1],
    [0.23, 0],
    [0.36, 0],
    [0.8, 1],
    [0.97, 0],
  ],
  [
    [0.1, 1],
    [0.23, 0],
    [0.36, 0],
    [0.86, 1],
  ],
  { camera: { yaw: 32, pitch: 9 }, still: 0.15, reps: 1 },
)
export const checks = seatChecks(0.1, 0.86)
