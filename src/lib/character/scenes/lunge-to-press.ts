import type { SceneChecks } from '../checks/types'
import { lerp, type V3 } from '../body'
import { dumbbell } from '../equipment/weights'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// The right foot steps back, then the left one. The press starts when both feet are down again.
type Moment = {
  t: number
  hip?: [number, number]
  lean?: number
  /** The foot that steps back. */
  foot?: [x: number, z: number, heel: number]
  /** 0 with the dumbbells at the shoulders, 1 overhead. */
  press?: number
}
const HOME: [number, number, number] = [-0.47, 0, 0]
const rep: Moment[] = [
  { t: 0 },
  { t: 0.045, hip: [-0.33, 0.87], lean: 2, foot: [-0.12, 0.07, 38] },
  { t: 0.09, hip: [-0.18, 0.765], lean: 5, foot: [0.36, 0.03, 48] },
  { t: 0.112, hip: [-0.13, 0.71], lean: 6, foot: [0.43, 0, 48] },
  { t: 0.16, hip: [0, 0.5], lean: 8, foot: [0.43, 0, 60] },
  { t: 0.19, hip: [0, 0.5], lean: 8, foot: [0.43, 0, 60] },
  { t: 0.24, hip: [-0.12, 0.7], lean: 6, foot: [0.43, 0, 62] },
  { t: 0.255, hip: [-0.17, 0.765], lean: 5, foot: [0.38, 0.02, 62] },
  { t: 0.295, hip: [-0.31, 0.875], lean: 2, foot: [-0.1, 0.07, 38] },
  { t: 0.335 },
  { t: 0.37, press: 0.45 },
  { t: 0.405, press: 1 },
  { t: 0.435, press: 1 },
  { t: 0.468, press: 0.45 },
]
// Up past the face, with the elbows under the weights.
const hand = (press: number, side: 1 | -1): V3 => [
  0.185 - 0.175 * press ** 2,
  side * (0.235 - 0.03 * press + 0.16 * press * (1 - press)),
  -0.05 + 0.575 * press,
]
const key = (moment: Moment, stepping: 'L' | 'R'): Key => {
  const { t, hip = [-0.37, 0.905], lean = 0, foot: [x, z, heel] = HOME, press = 0 } = moment
  const right = stepping === 'R'
  return {
    t: right ? t : t + 0.5,
    hip: [hip[0], 0, hip[1]],
    pelvis: { pitch: lean / 2 },
    chest: { pitch: lean },
    hands: { L: hand(press, 1), R: hand(press, -1) },
    elbows: {
      L: [-0.25 + 0.25 * press, -0.6 - 0.6 * press, -1 + 0.4 * press],
      R: [-0.25 + 0.25 * press, 0.6 + 0.6 * press, -1 + 0.4 * press],
    },
    feet: {
      L: right ? [HOME[0], -0.1, 0] : [x, -0.1, z],
      R: right ? [x, 0.1, z] : [HOME[0], 0.1, 0],
    },
    toes: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
    heels: right ? { L: 0, R: heel } : { L: heel, R: 0 },
    knees: { L: [-1, -0.08, -0.05], R: [-1, 0.08, -0.05] },
  }
}
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  onBall: ['L', 'R'],
  keys: [...rep.map((moment) => key(moment, 'R')), ...rep.map((moment) => key(moment, 'L'))],
  gear: ({ arms }) =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbell(lerp(arms[k].end, arms[k].tip, 0.5), [1, 0, 0], true).map((item) => ({
        ...item,
        name: `dumbbell${k}`,
      })),
    ),
}

export const scene = authored(movement, { camera: { yaw: 36, pitch: 8 }, still: 0.175 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 0.835, to: 0.5 },
    { point: 'footR', from: 0.335, to: 0 },
    { point: 'ballR', from: 0.112, to: 0.24 },
    { point: 'ballL', from: 0.612, to: 0.74 },
  ],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
