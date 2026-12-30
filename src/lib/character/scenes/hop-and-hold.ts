import type { SceneChecks } from '../checks/types'
import { jumped, stepping, type Jump } from '../jumps'
import type { CharacterScene } from '../scene'

// The near leg does everything. Three seconds pass between the landing and the step back.
const FRAMES = 156
const [LEAVE, LAND] = [29, 37]
const HELD = LAND + 72
const [START, END] = [0.2, -0.2]
const Y = -0.05
const free = { x: START + 0.24, y: 0.09, z: 0.17, heel: 55, toward: 0 }
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [
      [0, START + 0.055],
      [20, START + 0.05],
      [LEAVE, START - 0.12],
      [LAND, END + 0.11],
      [44, END + 0.055],
      [HELD, END + 0.055],
      [123, 0.05],
      [140, START + 0.055],
    ],
    y: [
      [0, Y],
      [HELD, Y],
      [123, 0.05],
      [130, 0.06],
      [141, Y],
    ],
    z: [
      [0, 0.985],
      [9, 0.985],
      [20, 0.82],
      [22, 0.82],
      [LEAVE, 1.015],
      [LAND, 0.94],
      [43, 0.79],
      [50, 0.8],
      [HELD, 0.8],
      [123, 0.955],
      [140, 0.985],
    ],
  },
  flights: [
    {
      leave: LEAVE,
      land: LAND,
      L: [{ at: 0.5, up: 0.07, heel: 28 }],
      R: [{ at: 0.5, up: 0.03 }],
    },
  ],
  L: [
    { f: 0, x: START, y: Y, z: 0, heel: 0, toward: 0 },
    { f: 22, heel: 0 },
    { f: LEAVE, heel: 50 },
    { f: LAND, x: END, heel: 14 },
    { f: LAND + 3, heel: 0 },
    ...stepping({ x: END, y: Y, z: 0, heel: 0, toward: 0 }, [
      [125, 134, { x: START, push: 20 }],
    ]).slice(1),
  ],
  R: [
    { f: 0, ...free },
    { f: 10 },
    { f: 22, x: free.x + 0.04, z: 0.16 },
    { f: LEAVE, x: free.x - 0.12, z: 0.24, heel: 40 },
    { f: LAND, x: END + 0.27, z: 0.22, heel: 50 },
    { f: 44, x: END + 0.32, z: 0.15, heel: 55 },
    { f: HELD },
    { f: 121, x: 0.16, z: 0, heel: 16 },
    { f: 124, heel: 0 },
    { f: 133, heel: 0 },
    { f: 139, heel: 32 },
    { f: 149, ...free },
  ],
  lean: [
    [0, 2],
    [9, 2],
    [21, 26],
    [LEAVE, 10],
    [LAND, 14],
    [44, 26],
    [HELD, 26],
    [124, 5],
    [140, 2],
  ],
  arms: {
    L: [
      [0, 0],
      [9, 2],
      [21, -42],
      [LEAVE, 55],
      [LAND, 38],
      [44, 12],
      [HELD, 12],
      [125, 0],
    ],
    R: [
      [0, 6],
      [9, 8],
      [21, -36],
      [LEAVE, 75],
      [LAND, 62],
      [44, 48],
      [HELD, 48],
      [125, 0],
      [142, 6],
    ],
  },
  reach: [[0, 0.47]],
  out: 0.27,
}

export const scene: CharacterScene = {
  body: jumped(jump),
  camera: { yaw: 32, pitch: 9 },
  still: 62 / FRAMES,
  reps: 1,
  shows: 'left',
}

const at = (frame: number) => frame / FRAMES
export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: at(136), to: at(LEAVE) },
    { point: 'footL', from: at(136), to: at(22) },
    { point: 'ballL', from: at(LAND), to: at(125) },
    { point: 'footL', from: at(LAND + 3), to: at(120) },
    { point: 'ballR', from: at(121), to: at(139) },
    { point: 'footR', from: at(124), to: at(133) },
  ],
  holds: [],
  quick: 24,
}
