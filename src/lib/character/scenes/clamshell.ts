import type { SceneChecks } from '../checks/types'
import { RAD } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// On the right side, facing the viewer: the heels stay together.
const movement: Movement = {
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
      hip: [0.1, 0, 0.14],
      pelvis: { pitch: 90, twist: 90 },
      chest: { pitch: 90, twist: 90 },
      hands: { L: [-0.22, -0.36, 0.06], R: [-0.78, -0.22, 0.05] },
      feet: { L: [0.66, -0.02, 0.15], R: [0.66, -0.02, 0.05] },
      toes: { L: [0.35, -1, 0], R: [0.35, -1, 0] },
      knees: { L: [0, -Math.cos(open), Math.sin(open)], R: [0, -1, 0] },
      instep: [-1, 0, 0],
    }
  }),
}

export const scene = authored(movement, { camera: { yaw: 12, pitch: 18 }, still: 0.48 })

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'handL' },
    { point: 'ankleR' },
    { point: 'ankleL', on: 'shoeR' },
  ],
  holds: [],
  accepted: [
    {
      rule: 'floor',
      parts: ['thighR', 'torso'],
      upTo: 6,
      why: 'The figure lies too low for its width.',
      todo: true,
    },
    {
      rule: 'floor',
      parts: ['foreR', 'upperR'],
      upTo: 11,
      why: 'The lower arm runs through the floor instead of under the head.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperL-torso'],
      upTo: 5,
      why: 'The top arm sinks into the ribs.',
      todo: true,
    },
  ],
}
