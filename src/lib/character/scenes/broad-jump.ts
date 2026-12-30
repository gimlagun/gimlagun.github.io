import type { SceneChecks } from '../checks/types'
import { jumped, opening, standing, walking, type Jump, type Steps } from '../jumps'
import type { CharacterScene } from '../scene'

const FRAMES = 180
const [LEAVE, LAND] = [33, 43]
/** Of the middle of the body. */
const [START, END] = [0.755, -0.645]
/** Round, back in three steps and round again. */
const [near, other] = opening(END, -1)
const [nearBack, otherBack] = opening(START, 1)
const back = walking({ L: standing('L', END, -1), R: standing('R', END, -1) }, [
  ['L', 86, 95, near],
  ['R', 94, 103, other],
  ['L', 102, 112, { x: -0.27, y: 0.09, toward: 180, heel: -8 }],
  ['R', 111, 122, { x: 0.13, y: -0.09, toward: 180, heel: -12 }],
  ['L', 121, 131, { x: 0.48, y: 0.1, toward: 180, heel: -10 }],
  ['R', 130, 140, nearBack],
  [
    'L',
    139,
    149,
    { ...otherBack, via: [{ at: 0.5, x: 0.7, y: 0.14, z: 0.06, heel: 20, toward: 125 }] },
  ],
  ['R', 148, 157, standing('R', START, -1)],
  ['L', 156, 164, standing('L', START, -1)],
])
/** Off both feet, then whole feet down in front. */
const foot = (k: 'L' | 'R'): Steps => [
  { f: 0, ...standing(k, START, -1) },
  { f: 24 },
  { f: 28, heel: 6 },
  { f: LEAVE, heel: 52 },
  { f: LAND, ...standing(k, END, -1) },
  ...back[k],
]
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [[0, 0.755], [8, 0.755], [24, 0.76], [LEAVE, 0.4], [LAND, -0.42], [51, -0.64], ...back.x],
    y: [[0, 0], ...back.y],
    z: [
      [0, 0.988],
      [8, 0.988],
      [23, 0.7],
      [25, 0.7],
      [LEAVE, 0.97],
      [LAND, 0.84],
      [50, 0.67],
      [74, 0.67],
      [88, 0.98],
      [170, 0.988],
    ],
  },
  flights: [
    {
      leave: LEAVE,
      land: LAND,
      L: [{ at: 0.45, up: 0.1, heel: 30 }],
      R: [{ at: 0.45, up: 0.1, heel: 30 }],
    },
  ],
  L: foot('L'),
  R: foot('R'),
  yaw: [[0, 0], ...back.yaw],
  lean: [
    [0, 0],
    [8, 0],
    [24, 42],
    [LEAVE, 28],
    [38, 26],
    [LAND, 36],
    [50, 42],
    [74, 42],
    [88, 2],
    [170, 0],
  ],
  arms: {
    L: [
      [0, 2],
      [9, 6],
      [21, -52],
      [23, -52],
      [LEAVE, 95],
      [36, 112],
      [LAND, 80],
      [51, 50],
      [74, 50],
      [89, 0],
      [98, 0],
      [107, -12],
      [117, 20],
      [127, -18],
      [137, 10],
      [150, 0],
      [170, 2],
    ],
    R: [
      [0, 2],
      [9, 6],
      [21, -52],
      [23, -52],
      [LEAVE, 95],
      [36, 112],
      [LAND, 80],
      [51, 50],
      [74, 50],
      [89, 0],
      [98, 0],
      [107, 12],
      [117, -20],
      [127, 18],
      [137, -10],
      [150, 0],
      [170, 2],
    ],
  },
  reach: [[0, 0.5]],
  out: 0.27,
}

export const scene: CharacterScene = {
  body: jumped(jump),
  camera: { yaw: 22, pitch: 8 },
  still: 37 / FRAMES,
  reps: 1,
}

const at = (frame: number) => frame / FRAMES
export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: at(165), to: at(24) },
    { point: 'footR', from: at(158), to: at(24) },
    { point: 'ballL', from: at(165), to: at(LEAVE) },
    { point: 'ballR', from: at(158), to: at(LEAVE) },
    { point: 'footL', from: at(LAND), to: at(81) },
    { point: 'footR', from: at(LAND), to: at(89) },
    { point: 'ballL', from: at(95), to: at(102) },
    { point: 'ballR', from: at(103), to: at(111) },
    { point: 'ballL', from: at(115), to: at(121) },
    { point: 'ballR', from: at(125), to: at(130) },
    { point: 'ballL', from: at(134), to: at(139) },
    { point: 'ballR', from: at(140), to: at(148) },
    { point: 'ballL', from: at(149), to: at(156) },
  ],
  holds: [],
  quick: 33,
}
