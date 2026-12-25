import type { SceneChecks } from '../checks/types'
import { onStairs, SPRINT, type Gait } from '../gait'
import type { CharacterScene } from '../scene'

// The same stairs as in stair climbing at twice the pace, with high knees and a sprinter's arms.
const [TREAD, RISE] = [0.29, 0.165]
const gait: Gait = {
  ...SPRINT,
  floor: 2 * RISE,
  steps: [
    {
      from: 0,
      to: 0.44,
      ahead: 0.2,
      land: 0,
      middle: 0,
      push: 14,
      settled: 0.05,
      rises: 0.2,
      knee: { most: 108, at: 0.42 },
      thigh: { most: 78, at: 0.54 },
      ankle: -4,
    },
  ],
  highest: 0.46,
  bounce: 0.02,
  reach: 0.985,
  lean: 13,
  pelvis: 10,
  pelvisTurns: 4,
  feetOut: 0.085,
}

export const scene: CharacterScene = {
  body: onStairs(gait, TREAD, RISE),
  camera: { yaw: 30, pitch: 8 },
  still: 0.8,
}

export const checks: SceneChecks = { planted: [], holds: [], quick: 38 }
