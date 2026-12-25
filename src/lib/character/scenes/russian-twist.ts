import type { SceneChecks } from '../checks/types'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

const seat = {
  hip: [0, 0, 0.13],
  feet: { L: [-0.6, -0.1, 0.16], R: [-0.6, 0.1, 0.16] },
  toes: { L: [-0.6, 0, 0.5], R: [-0.6, 0, 0.5] },
  knees: [-0.3, 0, 1],
} satisfies Partial<Key>
const twist = (t: number, yaw: number): Key => ({
  ...seat,
  t,
  pelvis: { yaw: yaw * 0.12, pitch: -32 },
  chest: { yaw, pitch: -20 },
  hands: { L: [0.29, 0.05, -0.11], R: [0.29, -0.05, -0.11] },
})
const movement: Movement = {
  handsOnChest: true,
  holdsBall: true,
  keys: [twist(0, 0), twist(0.25, 62), twist(0.5, 0), twist(0.75, -62)],
}

export const scene = authored(movement, { camera: { yaw: 42, pitch: 14 }, still: 0.25 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }],
  holds: [
    { hand: 'L', what: 'ball' },
    { hand: 'R', what: 'ball' },
  ],
  accepted: [
    {
      rule: 'through',
      parts: ['foreL-thighL', 'foreR-thighR', 'upperL-thighL', 'upperR-thighR'],
      upTo: 10,
      why: 'The arms pass through the thighs on the way to each side.',
      todo: true,
    },
  ],
}
