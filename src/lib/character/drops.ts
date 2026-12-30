// What drops from a box share: the step off its front, and the way back up for the next one. Times are
// in frames. What happens on the floor in between is up to the scene.
import type { SceneChecks } from './checks/types'
import { plyoBox } from './equipment/furniture'
import { opening, standing, walking, type Steps } from './jumps'
import type { Stops } from './throws'

const TOP = 0.3
/** Middle of the body: at the front of the box, where it lands, and where it turns on the box. */
const EDGE = 0.155
export const SPOT = -0.245
const BACK = 0.25
/** The far foot leaves the box, and both land. */
export const OFF = 31
export const DOWN = 36
/** From standing tall on the floor to standing on the box again. */
const CLIMB = 106

export const dropBox = { ...plyoBox(0.25, 0.5, TOP), name: 'box' }

type Curves = Record<'x' | 'y' | 'z' | 'lean' | 'arms', Stops>
/** Steps off, without a jump. The curves end where the feet land or just before. */
export const stepOff: Curves & Record<'L' | 'R', Steps> = {
  L: [
    { f: 0, ...standing('L', EDGE, -1, TOP) },
    { f: 13 },
    { f: 17, heel: 18 },
    { f: 22, x: EDGE - 0.19, z: TOP + 0.05, heel: 8 },
    { f: OFF, x: EDGE - 0.39, z: TOP - 0.06, heel: 10 },
    { f: DOWN, ...standing('L', SPOT, -1), heel: 24 },
  ],
  R: [
    { f: 0, ...standing('R', EDGE, -1, TOP) },
    { f: 25 },
    { f: OFF, heel: 48 },
    { f: DOWN, ...standing('R', SPOT, -1), heel: 24 },
  ],
  x: [
    [0, EDGE],
    [13, EDGE - 0.005],
    [24, EDGE - 0.085],
    [OFF, EDGE - 0.205],
    [DOWN, SPOT + 0.005],
  ],
  y: [
    [0, 0],
    [10, 0],
    [19, 0.06],
    [25, 0.06],
    [OFF, 0.03],
    [DOWN, 0],
  ],
  z: [
    [0, 1.288],
    [14, 1.288],
    [24, 1.265],
    [OFF, 1.23],
    [DOWN, 1],
  ],
  lean: [
    [0, 0],
    [13, 0],
    [OFF, 5],
    [DOWN, 14],
  ],
  arms: [
    [0, 0],
    [13, 0],
    [27, -40],
    [DOWN, -16],
  ],
}
export const fall = { leave: OFF, land: DOWN, R: [{ at: 0.35, up: 0.08, heel: 30 }] }

/** Round on the spot, up with the far foot first, and round again. It begins standing tall at the frame
 * `from`; leave some 8 frames after its end, `from` + 106, for a rest on top. */
export function climbBack(from: number) {
  const [near, other] = opening(SPOT, -1)
  const [nearBack, otherBack] = opening(BACK, 1)
  const at = (frame: number) => from + frame
  const up = (k: 'L' | 'R', push: number): Parameters<typeof walking>[1][number][3] => ({
    ...standing(k, BACK, 1, TOP),
    push,
    via: [
      { at: 0.35, x: -0.18, z: 0.25, heel: push },
      { at: 0.65, x: 0.05, z: 0.41, heel: push * 0.4 },
    ],
  })
  const back = walking({ L: standing('L', SPOT, -1), R: standing('R', SPOT, -1) }, [
    ['L', at(0), at(9), near],
    ['R', at(8), at(17), other],
    ['L', at(16), at(25), standing('L', SPOT, 1)],
    ['R', at(24), at(32), standing('R', SPOT, 1)],
    ['L', at(34), at(48), up('L', 30)],
    ['R', at(53), at(69), up('R', 48)],
    ['R', at(75), at(83), { ...nearBack, over: 0.05, push: 25 }],
    [
      'L',
      at(82),
      at(91),
      {
        ...otherBack,
        push: 25,
        via: [{ at: 0.5, x: 0.34, y: 0.03, z: TOP + 0.05, heel: 15, toward: 120 }],
      },
    ],
    ['R', at(90), at(98), { ...standing('R', EDGE, -1, TOP), over: 0.05, push: 25 }],
    ['L', at(97), at(105), { ...standing('L', EDGE, -1, TOP), over: 0.05, push: 25 }],
  ])
  const rest: Omit<Curves, 'x' | 'y'> = {
    z: [
      [at(0), 0.985],
      [at(34), 0.98],
      [at(48), 0.965],
      [at(53), 0.99],
      [at(69), 1.28],
      [at(CLIMB), 1.288],
    ],
    lean: [
      [at(0), 2],
      [at(32), 3],
      [at(51), 24],
      [at(69), 4],
      [at(81), 0],
    ],
    arms: [
      [at(0), 0],
      [at(32), 0],
      [at(51), 22],
      [at(69), 0],
    ],
  }
  return { ...back, ...rest }
}

/** The feet that stay put in a loop of so many frames: on the box before the drop, and on the way back
 * from the frame `from`. The landing is up to the scene. */
export function plantedAround(from: number, frames: number): SceneChecks['planted'] {
  const at = (frame: number) => frame / frames
  const back = (frame: number) => at(from + frame)
  return [
    { point: 'footL', on: 'box', from: back(106), to: at(13) },
    { point: 'footR', on: 'box', from: back(99), to: at(25) },
    { point: 'ballR', on: 'box', from: back(99), to: at(OFF) },
    { point: 'ballL', from: back(9), to: back(16) },
    { point: 'ballR', from: back(17), to: back(24) },
    { point: 'ballL', from: back(25), to: back(34) },
    { point: 'ballR', from: back(32), to: back(53) },
    { point: 'footL', on: 'box', from: back(48), to: back(77) },
    { point: 'footR', on: 'box', from: back(69), to: back(70) },
    { point: 'ballR', on: 'box', from: back(83), to: back(90) },
    { point: 'ballL', on: 'box', from: back(91), to: back(97) },
  ]
}
