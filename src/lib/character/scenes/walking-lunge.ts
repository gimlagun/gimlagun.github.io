import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// The picture stands still while both feet are down and moves along with the hips during each step:
// only then does the standing foot travel back.
type Foot = [x: number, z: number, heel: number]
type Moment = { t: number; hip: [number, number]; front: Foot; back: Foot; swing: number }

/** Half a loop, from the bottom of one lunge to the bottom of the next. `front` is the foot in front
 * at its start, `swing` how far that side's arm is forward. */
const step: Moment[] = [
  { t: 0, hip: [0, 0.5], front: [-0.47, 0, 0], back: [0.43, 0, 60], swing: -1 },
  { t: 0.03, hip: [0, 0.5], front: [-0.47, 0, 0], back: [0.43, 0, 60], swing: -1 },
  { t: 0.11, hip: [-0.03, 0.64], front: [-0.47, 0, 0], back: [0.43, 0, 62], swing: -0.8 },
  { t: 0.16, hip: [-0.05, 0.75], front: [-0.47, 0, 0], back: [0.43, 0, 68], swing: -0.5 },
  { t: 0.22, hip: [-0.03, 0.865], front: [-0.24, 0, 0], back: [0.18, 0.09, 55], swing: -0.1 },
  { t: 0.28, hip: [0.05, 0.895], front: [0.08, 0, 0], back: [-0.17, 0.11, 15], swing: 0.4 },
  { t: 0.34, hip: [0.08, 0.81], front: [0.36, 0, 18], back: [-0.42, 0.05, -8], swing: 0.8 },
  { t: 0.38, hip: [0.08, 0.735], front: [0.43, 0, 34], back: [-0.47, 0, 0], swing: 0.95 },
]
const arm = (forward: number, side: 1 | -1): V3 => [
  0.04 + 0.21 * forward,
  side * (0.25 - 0.03 * forward),
  -0.51 + 0.08 * forward + 0.07 * forward ** 2,
]
const foot = ([x, z]: Foot, y: number): V3 => [x, y, z]
const key = (moment: Moment, leading: 'L' | 'R'): Key => {
  const { t, hip, front, back, swing } = moment
  const ahead = leading === 'L'
  const [left, right] = ahead ? [front, back] : [back, front]
  const reach = ahead ? swing : -swing
  return {
    t: ahead ? t : t + 0.5,
    hip: [hip[0], 0, hip[1]],
    pelvis: { pitch: 3 },
    chest: { pitch: 6, twist: -7 * reach },
    hands: { L: arm(reach, 1), R: arm(-reach, -1) },
    elbows: { L: [1, -0.5, -0.2], R: [1, 0.5, -0.2] },
    feet: { L: foot(left, -0.1), R: foot(right, 0.1) },
    toes: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
    heels: { L: left[2], R: right[2] },
    knees: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
  }
}
const movement: Movement = {
  handsOnChest: true,
  onBall: ['L', 'R'],
  keys: [...step.map((moment) => key(moment, 'L')), ...step.map((moment) => key(moment, 'R'))],
}

export const scene = authored(movement, { camera: { yaw: 32, pitch: 9 }, still: 0.01 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 0.88, to: 0.16 },
    { point: 'ballR', from: 0.88, to: 0.16 },
    { point: 'footR', from: 0.38, to: 0.66 },
    { point: 'ballL', from: 0.38, to: 0.66 },
  ],
  holds: [],
}
