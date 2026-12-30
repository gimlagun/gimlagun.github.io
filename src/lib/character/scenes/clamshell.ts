import type { SceneChecks } from '../checks/types'
import { RAD } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// On the right side, facing the viewer: the heels stay together.
const movement: Movement = {
  fingers: [-1, -0.3, 0],
  keys: dense(18, (t) => {
    const open =
      ease(
        [
          [0, 0],
          [0.4, 52],
          [0.55, 52],
        ],
        t,
      ) * RAD
    return {
      hip: [0.1, 0, 0.18],
      pelvis: { pitch: 90, twist: 90 },
      // The ribs rise a little, with the lower arm folded under the head.
      chest: { pitch: 76, twist: 90 },
      hands: { L: [-0.25, -0.355, 0.05], R: [-0.6, -0.02, 0.13] },
      elbows: { L: [0.21, -1, 0.31], R: [-0.7, -1, -0.12] },
      feet: { L: [0.66, -0.02, 0.15], R: [0.66, -0.02, 0.05] },
      toes: { L: [0.35, -1, 0], R: [0.35, -1, 0] },
      knees: { L: [0, -Math.cos(open), Math.sin(open)], R: [0, -1, 0] },
      instep: [-1, 0, 0],
    }
  }),
}

export const scene = authored(movement, {
  camera: { yaw: 12, pitch: 18 },
  still: 0.48,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'handL' },
    { point: 'ankleR' },
    { point: 'ankleL', on: 'shoeR' },
  ],
  holds: [],
}
