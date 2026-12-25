import type { SceneChecks } from '../checks/types'
import { flowing, onSlope, strider, WALK, type Gait, type Step } from '../gait'
import type { CharacterScene } from '../scene'

const DEGREES = 10
const step = WALK.steps[0] as Step
// Full steps with the trunk tall. The leg lands bent, higher up the slope, and pushes long.
const gait: Gait = {
  ...WALK,
  stride: 1.05,
  steps: [
    {
      ...step,
      ahead: 0.2,
      land: -12,
      knee: { most: 66, at: 0.36 },
      thigh: { most: 42, at: 0.7 },
    },
  ],
  lean: DEGREES + 5,
  pelvis: DEGREES + 3,
  face: DEGREES,
}

export const scene: CharacterScene = {
  body: onSlope(flowing(strider(gait)), {
    degrees: DEGREES,
    up: 0.27,
    ahead: 0.75,
    behind: 0.85,
    wide: 0.56,
    thick: 0.07,
    posts: true,
  }),
  camera: { yaw: 30, pitch: 8 },
  still: 0.04,
}

export const checks: SceneChecks = {
  planted: [],
  holds: [],
  quick: 20,
  accepted: [
    {
      rule: 'jump',
      parts: ['toeL', 'toeR'],
      upTo: 15,
      why: 'The bent toes spring straight when the foot leaves the floor, within a frame or two.',
    },
  ],
}
