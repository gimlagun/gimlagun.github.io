import type { SceneChecks } from '../checks/types'
import { heldDuring, type CharacterScene } from '../scene'
import { breathing, heldUp, sidePlank } from '../supports'

// The right side for the whole loop: hips up once, a long hold in one line, and down.
const pose = sidePlank({ on: 'R', ankle: 0.064, low: 0.2, hips: 0.25 })

export const scene: CharacterScene = {
  body: (t) => pose(heldUp(t), 0.006 * breathing(t)),
  camera: { yaw: -14, pitch: 17 },
  still: 0.5,
  shows: 'right',
  parts: heldDuring([0.25, 0.75], 4),
}

export const checks: SceneChecks = {
  planted: [
    { point: 'elbowR' },
    { point: 'handR' },
    { point: 'ankleR' },
    { point: 'ankleL', on: 'shoeR' },
    { point: 'handL', on: 'torso' },
  ],
  holds: [],
}
