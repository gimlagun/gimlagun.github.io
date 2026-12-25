import type { SceneChecks } from '../checks/types'
import { flowing, onSlope, SPRINT, strider, type Gait, type Step } from '../gait'
import type { CharacterScene } from '../scene'

const DEGREES = 10
const step = SPRINT.steps[0] as Step
// Into the hill from the ankles, with high knees and a shorter stride than on the flat.
const gait: Gait = {
  ...SPRINT,
  stride: 1.75,
  steps: [
    {
      ...step,
      to: 0.31,
      ahead: 0.08,
      land: 16,
      middle: 12,
      push: 48,
      knee: { most: 114, at: 0.42 },
      thigh: { most: 86, at: 0.62 },
    },
  ],
  highest: 0.42,
  lean: DEGREES + 17,
  pelvis: DEGREES + 13,
  face: DEGREES + 4,
}

export const scene: CharacterScene = {
  body: onSlope(flowing(strider(gait)), {
    degrees: DEGREES,
    up: 0.21,
    ahead: 0.75,
    behind: 0.85,
    wide: 0.9,
    thick: 0.05,
  }),
  camera: { yaw: 30, pitch: 8 },
  still: 0.31,
}

export const checks: SceneChecks = { planted: [], holds: [], quick: 38 }
