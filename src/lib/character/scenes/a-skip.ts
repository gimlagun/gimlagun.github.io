import type { SceneChecks } from '../checks/types'
import { flowing, RUN, strider, type Gait, type Step } from '../gait'
import type { CharacterScene } from '../scene'

// Step, hop on the same foot with the other knee up, and change: each foot lands twice in a loop.
const landing: Step = {
  from: 0,
  to: 0.16,
  ahead: 0.04,
  land: 16,
  middle: 6,
  push: 34,
  settled: 0.07,
  rises: 0.08,
  knee: { most: 28, at: 0.5 },
  thigh: { most: 11, at: 0.5 },
  ankle: 12,
}
const afterHop: Step = {
  ...landing,
  from: 0.33,
  to: 0.5,
  ahead: 0.02,
  knee: { most: 98, at: 0.45 },
  thigh: { most: 90, at: 0.52 },
  ankle: -6,
}
const gait: Gait = {
  ...RUN,
  stride: 0.5,
  steps: [landing, afterHop],
  highest: 0.245,
  bounce: 0.042,
  hop: 0.02,
  reach: 0.992,
  lean: 2,
  pelvis: 0,
  face: 0,
  pelvisTurns: 0,
  chestTurns: 6,
  feetOut: 0.08,
  arms: {
    at: 0.26,
    shoulder: { back: -44, front: 42 },
    elbow: { back: 85, front: 92 },
    out: { back: 0.23, front: 0.16 },
  },
}

export const scene: CharacterScene = {
  body: flowing(strider(gait)),
  camera: { yaw: 30, pitch: 8 },
  still: 0.75,
}

export const checks: SceneChecks = { planted: [], holds: [], quick: 24 }
