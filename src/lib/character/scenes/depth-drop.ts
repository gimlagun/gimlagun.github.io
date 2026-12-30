import type { SceneChecks } from '../checks/types'
import { climbBack, DOWN, dropBox, fall, plantedAround, SPOT, stepOff } from '../drops'
import { jumped, type Jump, type Steps } from '../jumps'
import type { CharacterScene } from '../scene'

// Off the box with a step, down into a shallow squat and still for two and a half seconds. Then it
// stands up and climbs back.
const FRAMES = 240
const [STILL, HELD, TALL] = [48, 108, 124]
const back = climbBack(TALL)
const landing: Steps[number][] = [{ f: DOWN + 4, heel: 0 }]
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [...stepOff.x, [STILL, SPOT], [HELD, SPOT], ...back.x],
    y: [...stepOff.y, ...back.y],
    z: [...stepOff.z, [STILL, 0.79], [HELD, 0.79], ...back.z],
  },
  flights: [fall],
  L: [...stepOff.L, ...landing, ...back.L],
  R: [...stepOff.R, ...landing, ...back.R],
  yaw: [[0, 0], ...back.yaw],
  lean: [...stepOff.lean, [STILL, 28], [HELD, 28], ...back.lean],
  arms: [...stepOff.arms, [STILL, 35], [HELD, 35], ...back.arms],
  reach: [[0, 0.5]],
  out: 0.27,
}

export const scene: CharacterScene = {
  body: jumped(jump, { box: dropBox }),
  camera: { yaw: 26, pitch: 9 },
  still: 72 / FRAMES,
  reps: 1,
}

const at = (frame: number) => frame / FRAMES
export const checks: SceneChecks = {
  planted: [
    ...(plantedAround(TALL, FRAMES) ?? []),
    { point: 'ballL', from: at(DOWN), to: at(TALL) },
    { point: 'ballR', from: at(DOWN), to: at(TALL) },
    { point: 'footL', from: at(DOWN + 4), to: at(TALL - 5) },
    { point: 'footR', from: at(DOWN + 4), to: at(TALL + 3) },
  ],
  holds: [],
  quick: 32,
}
