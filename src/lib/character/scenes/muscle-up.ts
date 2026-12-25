import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

const BAR = 2.05
const swing = (
  t: number,
  hip: [number, number],
  pelvis: number,
  chest: number,
  elbows: V3,
  foot: [number, number],
): Key => ({
  t,
  hip: [hip[0], 0, hip[1]],
  pelvis: { pitch: pelvis },
  chest: { pitch: chest },
  hands: { L: [0, -0.23, BAR], R: [0, 0.23, BAR] },
  elbows,
  feet: { L: [foot[0], -0.08, foot[1]], R: [foot[0], 0.08, foot[1]] },
  toes: { L: [-1, 0, -0.7], R: [-1, 0, -0.7] },
  knees: [-1, 0, 0],
})
const movement: Movement = {
  feetOnHip: true,
  grips: true,
  keys: [
    swing(0, [0.03, 1.07], 0, 0, [0.5, 0, -1], [0.1, -0.8]),
    swing(0.26, [0.2, 1.5], -8, -16, [0.6, 0, -1], [-0.12, -0.78]),
    swing(0.42, [0.26, 1.78], 22, 44, [1, 0, 0.5], [-0.1, -0.76]),
    swing(0.58, [0.05, 2.12], 2, 4, [1, 0, 0], [0.08, -0.81]),
    swing(0.7, [0.05, 2.12], 2, 4, [1, 0, 0], [0.08, -0.81]),
    swing(0.84, [0.24, 1.62], 6, 14, [0.8, 0, -0.4], [-0.05, -0.78]),
  ],
  gear: () => [{ kind: 'rod', a: [0, -0.6, BAR], b: [0, 0.6, BAR], r: 0.018, name: 'bar' }],
}

export const scene = authored(movement, { camera: { yaw: 34, pitch: 6 }, still: 0.64 })

export const checks: SceneChecks = {
  planted: [],
  holds: [
    { hand: 'L', what: 'bar' },
    { hand: 'R', what: 'bar' },
  ],
  accepted: [
    {
      rule: 'bend',
      parts: ['elbowL', 'elbowR'],
      upTo: 12,
      why: 'The elbow folds too far as the chest passes the bar.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['head-bar', 'thighL-bar', 'thighR-bar', 'torso-bar'],
      upTo: 8,
      why: 'The bar cuts through the body: chest, thighs in the support, head on the way down.',
      todo: true,
    },
    {
      rule: 'through',
      parts: ['upperL-torso', 'upperR-torso'],
      upTo: 4,
      why: 'The arms sink into the ribs in the support.',
      todo: true,
    },
    {
      rule: 'jump',
      parts: ['elbowL', 'elbowR'],
      upTo: 15,
      why: 'The elbows swing round on the way down.',
      todo: true,
    },
  ],
}
