import type { SceneChecks } from '../checks/types'
import { onStairs, WALK, type Gait } from '../gait'
import type { CharacterScene } from '../scene'

// The stairs come down one step per half loop, and the standing foot rides on its step.
const [TREAD, RISE] = [0.29, 0.165]
const gait: Gait = {
  ...WALK,
  floor: 2 * RISE,
  steps: [
    {
      from: 0,
      to: 0.6,
      ahead: 0.24,
      land: 0,
      middle: 0,
      push: 22,
      settled: 0.05,
      rises: 0.42,
      knee: { most: 92, at: 0.42 },
      thigh: { most: 66, at: 0.62 },
      ankle: -4,
    },
  ],
  highest: 0.3,
  bounce: 0.012,
  reach: 0.985,
  lean: 9,
  pelvis: 8,
  pelvisTurns: 4,
  feetOut: 0.085,
  arms: {
    ...WALK.arms,
    shoulder: { back: -22, front: 18 },
    elbow: { back: 48, front: 66 },
  },
}

export const scene: CharacterScene = {
  body: onStairs(gait, TREAD, RISE),
  camera: { yaw: 30, pitch: 8 },
  still: 0.95,
}

export const checks: SceneChecks = { planted: [], holds: [], quick: 20 }
