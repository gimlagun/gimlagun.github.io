import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { jumped, type Jump } from '../jumps'
import type { CharacterScene } from '../scene'

// Facing the viewer, so that the floor on both sides of the box is seen. Half a loop is one swap: up and
// across, both feet in the air for a moment, the other foot on the box.
const HALF = 17
const [LEAVE, LAND] = [4, 11]
const TOP = 0.2
const Y = -0.055
/** From the middle of the box to the foot on the floor, and to the one on the box. */
const [WIDE, NEAR] = [0.42, 0.03]
const jump: Jump = {
  frames: 1000,
  weight: {
    x: [
      [0, 0.28],
      [LEAVE, 0.19],
      [LAND, -0.19],
      [HALF, -0.28],
    ],
    z: [
      [0, 0.87],
      [LEAVE, 0.97],
      [LAND, 0.965],
      [HALF, 0.87],
    ],
  },
  flights: [
    {
      leave: LEAVE,
      land: LAND,
      L: [{ at: 0.45, up: 0.07, heel: 22 }],
      R: [{ at: 0.45, up: 0.04, heel: 22 }],
    },
  ],
  L: [
    { f: 0, x: WIDE, y: Y, z: 0, heel: 0, toward: 94 },
    { f: 1, heel: 2 },
    { f: LEAVE, heel: 38 },
    { f: LAND, x: -NEAR, z: TOP, heel: 0, toward: 92 },
    { f: HALF },
  ],
  R: [
    { f: 0, x: NEAR, y: Y, z: TOP, heel: 0, toward: 88 },
    { f: 1, heel: 2 },
    { f: LEAVE, heel: 25 },
    { f: LAND, x: -WIDE, z: 0, heel: 20, toward: 86 },
    { f: LAND + 3, heel: 0 },
    { f: HALF },
  ],
  yaw: [[0, 90]],
  lean: [[0, 14]],
  look: [[0, 22]],
  arms: {
    L: [
      [0, 22],
      [HALF, 62],
    ],
    R: [
      [0, 62],
      [HALF, 22],
    ],
  },
  reach: [[0, 0.37]],
}

export const scene: CharacterScene = {
  body: jumped(jump, {
    half: { frames: HALF, facing: 90 },
    box: { ...plyoBox(0, 0.42, TOP), name: 'box' },
  }),
  camera: { yaw: 14, pitch: 13 },
  still: 0,
}

const at = (frame: number) => frame / (2 * HALF)
export const checks: SceneChecks = {
  planted: [
    { point: 'footL', on: 'box', from: at(LAND), to: at(HALF + 1) },
    { point: 'ballL', on: 'box', from: at(LAND), to: at(HALF + LEAVE) },
    { point: 'ballR', from: at(LAND), to: at(HALF + LEAVE) },
    { point: 'footR', on: 'box', from: at(HALF + LAND), to: at(1) },
    { point: 'ballR', on: 'box', from: at(HALF + LAND), to: at(LEAVE) },
    { point: 'ballL', from: at(HALF + LAND), to: at(LEAVE) },
  ],
  holds: [],
  quick: 30,
  accepted: [
    {
      rule: 'jump',
      parts: ['footL', 'footR', 'toeL', 'toeR', 'kneeL', 'kneeR'],
      upTo: 24,
      why: 'Seven frames in the air: a foot that stands goes along with the body within one frame.',
    },
  ],
}
