import type { SceneChecks } from '../checks/types'
import { jumped, type Jump, type Steps } from '../jumps'
import type { CharacterScene } from '../scene'

// Half a loop is one jump of half a circle, past the viewer; the other half goes back the same way. It
// starts at the end of the hold. On the floor only the chest winds up: the feet turn in the air.
const HALF = 60
const [LEAVE, LAND] = [25, 36]
const foot = (side: 1 | -1, facing: 1 | -1) => ({
  x: 0.055 * facing,
  y: -0.13 * side * facing,
  toward: (facing === 1 ? 180 : 0) - 8 * side,
})
const steps = (side: 1 | -1): Steps => [
  { f: 0, ...foot(side, -1), z: 0, heel: 0 },
  { f: 19, heel: 0 },
  { f: LEAVE, heel: 52 },
  { f: LAND, ...foot(side, 1), heel: 20 },
  { f: LAND + 3, heel: 0 },
  { f: HALF, heel: 0 },
]
const jump: Jump = {
  frames: 1000,
  weight: {
    x: [
      [0, 0],
      [LEAVE, 0],
      [LAND, 0],
      [HALF, 0],
    ],
    z: [
      [0, 0.72],
      [7, 0.72],
      [16, 0.68],
      [18, 0.68],
      [LEAVE, 1.035],
      [LAND, 0.94],
      [43, 0.71],
      [47, 0.72],
      [HALF, 0.72],
    ],
  },
  flights: [
    {
      leave: LEAVE,
      land: LAND,
      L: [{ at: 0.5, up: 0.03, heel: 45 }],
      R: [{ at: 0.5, up: 0.03, heel: 45 }],
    },
  ],
  L: steps(-1),
  R: steps(1),
  yaw: [
    [0, 0],
    [20, 0],
    [LEAVE, 14],
    [34, 166],
    [LAND, 178],
    [42, 180],
    [HALF, 180],
  ],
  ahead: [
    [0, 0],
    [7, 0],
    [17, -18],
    [LEAVE, 20],
    [31, 14],
    [LAND, 2],
    [43, 0],
    [HALF, 0],
  ],
  lean: [
    [0, 30],
    [7, 30],
    [17, 34],
    [LEAVE, 4],
    [31, 2],
    [LAND, 10],
    [43, 30],
    [HALF, 30],
  ],
  arms: [
    [0, 45],
    [5, 45],
    [15, -45],
    [LEAVE, 88],
    [29, 98],
    [LAND, 62],
    [44, 45],
    [HALF, 45],
  ],
  reach: [
    [0, 0.46],
    [17, 0.48],
    [30, 0.42],
    [44, 0.46],
    [HALF, 0.46],
  ],
}

export const scene: CharacterScene = {
  body: jumped(jump, { half: { frames: HALF, facing: 90 } }),
  camera: { yaw: 14, pitch: 9 },
  still: 30 / (2 * HALF),
  reps: 2,
}

const at = (frame: number) => frame / (2 * HALF)
export const checks: SceneChecks = {
  planted: (['L', 'R'] as const).flatMap((k) => [
    { point: `ball${k}` as const, from: at(LAND), to: at(HALF + LEAVE) },
    { point: `ball${k}` as const, from: at(HALF + LAND), to: at(LEAVE) },
    { point: `foot${k}` as const, from: at(LAND + 3), to: at(HALF + 17) },
    { point: `foot${k}` as const, from: at(HALF + LAND + 3), to: at(19) },
  ]),
  holds: [],
  quick: 30,
}
