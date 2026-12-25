import { HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import type { Key, Movement } from '../perform'
import { feet, plank, rolling, spot } from '../poses'
import { authored } from '../scene'

// The whole range: down to a squat, feet back to a plank, chest to just above the floor, feet in again,
// and a jump with straight legs and arms.
const WIDTH = 0.52
const press = (shoulders?: number) => plank({ width: WIDTH, shoulders })
const FLOOR = press().hands

/** Both feet: where their balls are, how high, and how far the heels are up. */
const soles = (x: number, z: number, heel: number, out = 0.1) =>
  feet({
    L: rolling(spot('L', x, { z, out, toesOut: 4 }), heel),
    R: rolling(spot('R', x, { z, out, toesOut: 4 }), heel),
  })
const hands = (x: number, out: number, z: number): Key['hands'] => ({
  L: [x, -out, z],
  R: [x, out, z],
})
const pair = ([x, out, z]: V3) => ({ L: [x, -out, z] as V3, R: [x, out, z] as V3 })

/** Elbows turn along with the arms: behind them, then under them, then in front. */
const ELBOWS = {
  down: [1, 0.5, 0],
  ahead: [0.1, 0.6, -1],
  up: [-1, 0.7, -0.2],
} satisfies Record<string, V3>

type Upright = { hip: [x: number, z: number]; lean: [pelvis: number, chest: number] }
const body = ({ hip: [x, z], lean: [pelvis, chest] }: Upright) => ({
  hip: [x, 0, z] as V3,
  pelvis: { pitch: pelvis },
  chest: { pitch: chest },
  face: { pitch: chest * 0.75 },
  knees: pair([-1, 0.04, 0]),
  elbows: pair(ELBOWS.down),
})
const lying = (t: number, shoulders?: number): Key => ({
  ...press(shoulders),
  ...soles(0.8, 0, 72, HIP),
  t,
})
const onFloor = (t: number, pose: Upright, foot: Parameters<typeof soles>): Key => ({
  t,
  ...body(pose),
  ...soles(...foot),
  hands: FLOOR,
})

const stand = { ...body({ hip: [0, 0.905], lean: [0, 0] }), ...soles(-0.1, 0, 0) }
const movement: Movement = {
  onBall: ['L', 'R'],
  fingers: [-1, 0, 0],
  keys: [
    { t: 0, ...stand, hands: hands(-0.03, 0.25, 0.875) },
    {
      t: 0.065,
      ...body({ hip: [0.1, 0.66], lean: [34, 44] }),
      ...soles(-0.1, 0, 0),
      hands: hands(-0.4, 0.27, 0.6),
    },
    onFloor(0.13, { hip: [0, 0.46], lean: [68, 80] }, [-0.1, 0, 6]),
    onFloor(0.155, { hip: [0, 0.47], lean: [69, 81] }, [-0.04, 0.02, 30]),
    onFloor(0.2, { hip: [0.05, 0.5], lean: [77, 83] }, [0.3, 0.1, 56]),
    lying(0.255),
    lying(0.285),
    lying(0.335, 0.4),
    lying(0.39, 0.19),
    lying(0.415, 0.19),
    lying(0.47, 0.4),
    lying(0.52),
    lying(0.545),
    onFloor(0.595, { hip: [0.05, 0.5], lean: [77, 83] }, [0.3, 0.1, 56]),
    onFloor(0.64, { hip: [0, 0.47], lean: [69, 81] }, [-0.04, 0.02, 28]),
    onFloor(0.66, { hip: [0, 0.46], lean: [68, 80] }, [-0.1, 0, 6]),
    {
      t: 0.715,
      ...body({ hip: [0.09, 0.64], lean: [32, 40] }),
      ...soles(-0.1, 0, 4),
      hands: hands(-0.6, 0.25, 0.72),
      elbows: pair([0.7, 0.6, -0.6]),
    },
    {
      t: 0.765,
      ...body({ hip: [-0.05, 0.97], lean: [4, 6] }),
      ...soles(-0.1, 0, 42),
      hands: hands(-0.44, 0.22, 1.6),
      elbows: pair(ELBOWS.ahead),
    },
    {
      t: 0.79,
      ...body({ hip: [-0.045, 1.12], lean: [2, 3] }),
      ...soles(-0.09, 0.12, 50),
      hands: hands(-0.24, 0.21, 1.97),
      elbows: pair([-0.6, 0.7, -0.6]),
    },
    {
      t: 0.815,
      ...body({ hip: [-0.04, 1.18], lean: [0, 0] }),
      ...soles(-0.08, 0.2, 48),
      hands: hands(-0.08, 0.2, 2.15),
      elbows: pair(ELBOWS.up),
    },
    {
      t: 0.865,
      ...body({ hip: [-0.05, 0.97], lean: [3, 5] }),
      ...soles(-0.1, 0, 42),
      hands: hands(-0.42, 0.22, 1.7),
      elbows: pair([-0.6, 0.7, -0.6]),
    },
    {
      t: 0.91,
      ...body({ hip: [0.03, 0.8], lean: [14, 17] }),
      ...soles(-0.1, 0, 0),
      hands: hands(-0.5, 0.25, 1.1),
      elbows: pair([0.4, 0.6, -0.9]),
    },
    { t: 0.97, ...stand, hands: hands(-0.03, 0.25, 0.875) },
  ],
}

export const scene = authored(movement, { camera: { yaw: 30, pitch: 8 }, still: 0.405 })

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: 0.88, to: 0.13 },
    { point: 'ballR', from: 0.88, to: 0.13 },
    { point: 'ballL', from: 0.26, to: 0.54 },
    { point: 'ballR', from: 0.26, to: 0.54 },
    { point: 'ballL', from: 0.65, to: 0.75 },
    { point: 'ballR', from: 0.65, to: 0.75 },
    { point: 'handL', from: 0.135, to: 0.655 },
    { point: 'handR', from: 0.135, to: 0.655 },
  ],
  holds: [],
  quick: 24,
}
