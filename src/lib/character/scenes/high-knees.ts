import type { SceneChecks } from '../checks/types'
import { flowing, RUN, strider, type Gait, type Step } from '../gait'
import type { CharacterScene } from '../scene'

// Running on the spot, on the balls of the feet: the floor stands still.
const step: Step = {
  from: 0,
  to: 0.4,
  ahead: -0.045,
  land: 20,
  middle: 9,
  push: 34,
  settled: 0.12,
  rises: 0.2,
  knee: { most: 96, at: 0.48 },
  thigh: { most: 88, at: 0.52 },
  ankle: 0,
}
const gait: Gait = {
  ...RUN,
  stride: 0,
  steps: [step],
  highest: 0.45,
  bounce: 0.022,
  reach: 0.992,
  lean: 2,
  pelvis: 0,
  face: 0,
  pelvisTurns: 0,
  chestTurns: 7,
  feetOut: 0.08,
  arms: {
    at: 0.21,
    shoulder: { back: -46, front: 32 },
    elbow: { back: 85, front: 96 },
    out: { back: 0.23, front: 0.15 },
  },
}

export const scene: CharacterScene = {
  body: flowing(strider(gait)),
  camera: { yaw: 30, pitch: 8 },
  still: 0.71,
}

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: 0.02, to: 0.39 },
    { point: 'ballR', from: 0.52, to: 0.89 },
  ],
  holds: [],
  quick: 26,
}
