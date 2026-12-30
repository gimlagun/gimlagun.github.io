import type { SceneChecks } from '../checks/types'
import { climbBack, DOWN, dropBox, fall, plantedAround, SPOT, stepOff } from '../drops'
import { jumped, type Jump, type Steps } from '../jumps'
import type { CharacterScene } from '../scene'

// Off the box with a step, down and up again within a quarter of a second, then round, up onto the box
// and round again, for a rest on top.
const FRAMES = 192
const [UP, LAND, TALL] = [42, 54, 78]
const back = climbBack(TALL)
const bounce: Steps[number][] = [
  { f: 39, heel: 5 },
  { f: UP, heel: 52 },
  { f: LAND, heel: 20 },
  { f: LAND + 3, heel: 0 },
]
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [
      ...stepOff.x,
      [39, SPOT - 0.035],
      [UP, SPOT - 0.045],
      [LAND, SPOT - 0.015],
      [60, SPOT],
      ...back.x,
    ],
    y: [...stepOff.y, ...back.y],
    z: [...stepOff.z, [39, 0.9], [UP, 1.055], [LAND, 0.94], [61, 0.75], [64, 0.75], ...back.z],
  },
  flights: [
    fall,
    {
      leave: UP,
      land: LAND,
      L: [{ at: 0.4, heel: 55 }],
      R: [{ at: 0.4, heel: 55 }],
    },
  ],
  L: [...stepOff.L, ...bounce, ...back.L],
  R: [...stepOff.R, ...bounce, ...back.R],
  yaw: [[0, 0], ...back.yaw],
  lean: [...stepOff.lean, [39, 20], [UP, 4], [48, 0], [LAND, 12], [61, 32], [64, 32], ...back.lean],
  arms: [...stepOff.arms, [39, 30], [UP, 84], [47, 124], [LAND, 85], [62, 10], ...back.arms],
  reach: [[0, 0.5]],
  out: 0.27,
}

export const scene: CharacterScene = {
  body: jumped(jump, { box: dropBox }),
  camera: { yaw: 26, pitch: 9 },
  still: 47 / FRAMES,
  reps: 1,
}

const at = (frame: number) => frame / FRAMES
export const checks: SceneChecks = {
  planted: [
    ...(plantedAround(TALL, FRAMES) ?? []),
    { point: 'ballL', from: at(DOWN), to: at(UP) },
    { point: 'ballR', from: at(DOWN), to: at(UP) },
    { point: 'footL', from: at(LAND + 3), to: at(73) },
    { point: 'footR', from: at(LAND + 3), to: at(81) },
  ],
  holds: [],
  quick: 32,
}
