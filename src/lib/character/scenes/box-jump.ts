import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { jumped, stepping, type Jump } from '../jumps'
import type { CharacterScene } from '../scene'

const FRAMES = 120
const TOP = 0.4
const [LEAVE, LAND] = [29, 39]
const START = 0.18
const ON = -0.4
const foot = (y: number) => ({ x: START, y, z: 0, heel: 0, toward: 0 })
const up = [
  { f: 21, heel: 0 },
  { f: LEAVE, heel: 54 },
  { f: LAND, x: ON, z: TOP, heel: 6 },
  { f: LAND + 2, heel: 0 },
]
const top = (y: number) => ({ x: ON, y, z: TOP, heel: 0, toward: 0 })
/** The legs stay long at first and then come up over the edge. */
const tuck = [
  { at: 0.15, up: -0.03 },
  { at: 0.45, up: 0.11, heel: 18 },
]
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [
      [0, START + 0.055],
      [7, START + 0.055],
      [20, START + 0.05],
      [LEAVE, START - 0.11],
      [LAND, ON + 0.1],
      [45, ON + 0.055],
      [68, ON + 0.055],
      [80, ON + 0.09],
      [87, ON + 0.17],
      [95, START],
      [107, START + 0.055],
    ],
    y: [
      [0, 0],
      [66, 0],
      [72, -0.06],
      [86, -0.05],
      [94, 0.07],
      [100, 0.06],
      [109, 0],
    ],
    z: [
      [0, 0.988],
      [7, 0.988],
      [18, 0.74],
      [20, 0.74],
      [LEAVE, 1.03],
      [LAND, 1.28],
      [45, 1.15],
      [47, 1.15],
      [58, 1.388],
      [68, 1.388],
      [87, 0.98],
      [95, 0.98],
      [108, 0.988],
    ],
  },
  flights: [
    {
      leave: LEAVE,
      land: LAND,
      L: tuck,
      R: tuck,
    },
  ],
  L: [
    { f: 0, ...foot(-0.12) },
    ...up,
    ...stepping(top(-0.12), [
      [
        94,
        107,
        {
          ...foot(-0.12),
          push: 15,
          via: [
            { at: 0.3, x: -0.2, z: 0.5, heel: 12 },
            { at: 0.6, x: 0.1, z: 0.36, heel: 20 },
          ],
        },
      ],
    ]).slice(1),
  ],
  R: [
    { f: 0, ...foot(0.12) },
    ...up,
    ...stepping(top(0.12), [
      [
        70,
        87,
        {
          ...foot(0.12),
          heel: 24,
          push: 15,
          via: [
            { at: 0.25, x: -0.22, z: 0.46, heel: 14 },
            { at: 0.55, x: 0.1, z: 0.3, heel: 30 },
          ],
        },
      ],
    ]).slice(1),
  ],
  lean: [
    [0, 0],
    [7, 0],
    [20, 38],
    [LEAVE, 14],
    [33, 12],
    [LAND, 22],
    [46, 30],
    [58, 0],
    [68, 0],
    [84, 24],
    [90, 22],
    [107, 0],
  ],
  arms: [
    [0, 0],
    [7, 3],
    [17, -48],
    [19, -48],
    [LEAVE, 95],
    [32, 112],
    [LAND, 75],
    [47, 45],
    [59, 0],
    [68, 0],
    [84, 18],
    [107, 0],
  ],
  reach: [[0, 0.5]],
  out: 0.27,
}

export const scene: CharacterScene = {
  body: jumped(jump, { box: { ...plyoBox(-0.38, 0.5, TOP), name: 'box' } }),
  camera: { yaw: 28, pitch: 9 },
  still: 34 / FRAMES,
  reps: 1,
}

const at = (frame: number) => frame / FRAMES
export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: at(107), to: at(21) },
    { point: 'ballL', from: at(107), to: at(LEAVE) },
    { point: 'ballR', from: at(87), to: at(LEAVE) },
    { point: 'footR', from: at(90), to: at(21) },
    { point: 'footL', on: 'box', from: at(LAND), to: at(89) },
    { point: 'footR', on: 'box', from: at(LAND), to: at(65) },
  ],
  holds: [],
  quick: 31,
}
