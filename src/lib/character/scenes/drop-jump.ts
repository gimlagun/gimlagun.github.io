import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { jumped, opening, standing, walking, type Jump, type Steps } from '../jumps'
import type { CharacterScene } from '../scene'

// Off the box with a step, down and up again within a quarter of a second, then round, up onto the box
// and round again, for a rest on top.
const FRAMES = 192
const TOP = 0.3
const [OFF, DOWN, UP, LAND] = [31, 36, 42, 54]
/** Middle of the body: at the front of the box, where it lands, and where it turns on the box. */
const [EDGE, SPOT, BACK] = [0.155, -0.245, 0.25]
/** Round on the spot, up with the far foot first, and round again. */
const [near, other] = opening(SPOT, -1)
const [nearBack, otherBack] = opening(BACK, 1)
const up = (k: 'L' | 'R', push: number): Parameters<typeof walking>[1][number][3] => ({
  ...standing(k, BACK, 1, TOP),
  push,
  via: [
    { at: 0.35, x: -0.18, z: 0.25, heel: push },
    { at: 0.65, x: 0.05, z: 0.41, heel: push * 0.4 },
  ],
})
const back = walking({ L: standing('L', SPOT, -1), R: standing('R', SPOT, -1) }, [
  ['L', 78, 87, near],
  ['R', 86, 95, other],
  ['L', 94, 103, standing('L', SPOT, 1)],
  ['R', 102, 110, standing('R', SPOT, 1)],
  ['L', 112, 126, up('L', 30)],
  ['R', 131, 147, up('R', 48)],
  ['R', 153, 161, { ...nearBack, over: 0.05, push: 25 }],
  [
    'L',
    160,
    169,
    {
      ...otherBack,
      push: 25,
      via: [{ at: 0.5, x: 0.34, y: 0.03, z: TOP + 0.05, heel: 15, toward: 120 }],
    },
  ],
  ['R', 168, 176, { ...standing('R', EDGE, -1, TOP), over: 0.05, push: 25 }],
  ['L', 175, 183, { ...standing('L', EDGE, -1, TOP), over: 0.05, push: 25 }],
])
const bounce = (k: 'L' | 'R'): Steps => [
  { f: DOWN, ...standing(k, SPOT, -1), heel: 24 },
  { f: 39, heel: 5 },
  { f: UP, heel: 52 },
  { f: LAND, heel: 20 },
  { f: LAND + 3, heel: 0 },
  ...back[k],
]
const left: Steps = [
  { f: 0, ...standing('L', EDGE, -1, TOP) },
  { f: 13 },
  { f: 17, heel: 18 },
  { f: 22, x: EDGE - 0.19, z: TOP + 0.05, heel: 8 },
  { f: OFF, x: EDGE - 0.39, z: TOP - 0.06, heel: 10 },
  ...bounce('L'),
]
const right: Steps = [
  { f: 0, ...standing('R', EDGE, -1, TOP) },
  { f: 25 },
  { f: OFF, heel: 48 },
  ...bounce('R'),
]
const jump: Jump = {
  frames: FRAMES,
  weight: {
    x: [
      [0, EDGE],
      [13, EDGE - 0.005],
      [24, EDGE - 0.085],
      [OFF, EDGE - 0.205],
      [DOWN, SPOT + 0.005],
      [39, SPOT - 0.035],
      [UP, SPOT - 0.045],
      [LAND, SPOT - 0.015],
      [60, SPOT],
      ...back.x,
    ],
    y: [[0, 0], [10, 0], [19, 0.06], [25, 0.06], [OFF, 0.03], [DOWN, 0], ...back.y],
    z: [
      [0, 1.288],
      [14, 1.288],
      [24, 1.265],
      [OFF, 1.23],
      [DOWN, 1],
      [39, 0.9],
      [UP, 1.055],
      [LAND, 0.94],
      [61, 0.75],
      [64, 0.75],
      [78, 0.985],
      [112, 0.98],
      [126, 0.965],
      [131, 0.99],
      [147, 1.28],
      [184, 1.288],
    ],
  },
  flights: [
    {
      leave: OFF,
      land: DOWN,
      R: [{ at: 0.35, up: 0.08, heel: 30 }],
    },
    {
      leave: UP,
      land: LAND,
      L: [{ at: 0.4, heel: 55 }],
      R: [{ at: 0.4, heel: 55 }],
    },
  ],
  L: left,
  R: right,
  yaw: [[0, 0], ...back.yaw],
  lean: [
    [0, 0],
    [13, 0],
    [OFF, 5],
    [DOWN, 14],
    [39, 20],
    [UP, 4],
    [48, 0],
    [LAND, 12],
    [61, 32],
    [64, 32],
    [78, 2],
    [110, 3],
    [129, 24],
    [147, 4],
    [159, 0],
  ],
  arms: [
    [0, 0],
    [13, 0],
    [27, -40],
    [DOWN, -16],
    [39, 30],
    [UP, 84],
    [47, 124],
    [LAND, 85],
    [62, 10],
    [78, 0],
    [110, 0],
    [129, 22],
    [147, 0],
  ],
  reach: [[0, 0.5]],
  out: 0.27,
}

export const scene: CharacterScene = {
  body: jumped(jump, { box: { ...plyoBox(0.25, 0.5, TOP), name: 'box' } }),
  camera: { yaw: 26, pitch: 9 },
  still: 47 / FRAMES,
}

const at = (frame: number) => frame / FRAMES
export const checks: SceneChecks = {
  planted: [
    { point: 'footL', on: 'box', from: at(184), to: at(13) },
    { point: 'footR', on: 'box', from: at(177), to: at(25) },
    { point: 'ballR', on: 'box', from: at(177), to: at(OFF) },
    { point: 'ballL', from: at(DOWN), to: at(UP) },
    { point: 'ballR', from: at(DOWN), to: at(UP) },
    { point: 'footL', from: at(LAND + 3), to: at(73) },
    { point: 'footR', from: at(LAND + 3), to: at(81) },
    { point: 'ballL', from: at(87), to: at(94) },
    { point: 'ballR', from: at(95), to: at(102) },
    { point: 'ballL', from: at(103), to: at(112) },
    { point: 'ballR', from: at(110), to: at(131) },
    { point: 'footL', on: 'box', from: at(126), to: at(155) },
    { point: 'footR', on: 'box', from: at(147), to: at(148) },
    { point: 'ballR', on: 'box', from: at(161), to: at(168) },
    { point: 'ballL', on: 'box', from: at(169), to: at(175) },
  ],
  holds: [],
  quick: 32,
}
