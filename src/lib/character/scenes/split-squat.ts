import type { SceneChecks } from '../checks/types'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Both feet are flat at the top. The back foot turns up over its ball on the way down.
const pose = (t: number, x: number, z: number, heel: number, lean: number): Key => ({
  t,
  hip: [x, 0, z],
  pelvis: { pitch: lean / 2 },
  chest: { pitch: lean },
  // On the hips.
  hands: { L: [0.01, 0.2, -0.34], R: [0.01, -0.2, -0.34] },
  elbows: { L: [0.7, -1, 0], R: [0.7, 1, 0] },
  feet: { L: [-0.47, -0.11, 0], R: [0.43, 0.11, 0] },
  toes: { L: [-1, -0.08, 0], R: [-1, 0, 0] },
  heels: { L: 0, R: heel },
  knees: { L: [-1, -0.08, 0], R: [-1, 0.05, -0.3] },
})
const movement: Movement = {
  handsOnChest: true,
  onBall: ['L', 'R'],
  keys: [
    pose(0, 0.06, 0.76, 0, 2),
    pose(0.12, 0.05, 0.725, 14, 3),
    pose(0.3, 0.015, 0.59, 45, 6),
    pose(0.47, 0, 0.495, 60, 8),
    pose(0.57, 0, 0.495, 60, 8),
    pose(0.75, 0.02, 0.61, 42, 6),
    pose(0.9, 0.05, 0.725, 14, 3),
  ],
}

export const scene = authored(movement, {
  camera: { yaw: 32, pitch: 9 },
  still: 0.52,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'ballR' },
    { point: 'handL', on: 'torso' },
    { point: 'handR', on: 'torso' },
  ],
  holds: [],
}
