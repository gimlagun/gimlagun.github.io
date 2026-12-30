import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { BAND, PULL, pulley, stirrup } from '../cables'
import { mat } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { along, pressing, type Reach } from '../overhead'
import { kneeling } from '../poses'
import { authored } from '../scene'

// Tall on the knees, a little behind the high anchor, with one half of the band in each hand. The arms
// start long, in line with the band, and the elbows lead down beside the ribs.
const PATH: [number, Reach][] = [
  [0, [0.31, 0.21, 0.437]],
  [0.5, [0.25, 0.27, 0.2]],
  [1, [0.15, 0.3, -0.07]],
]
const ANCHOR: V3 = [-0.86, 0, 2.02]
const LEAN = -3
const camera = { yaw: 20, pitch: 10 }
const band = { line: 'band', r: BAND }

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => ({
      ...kneeling(LEAN),
      face: { pitch: -8 },
      ...pressing(along(PATH, ease(PULL, t)), [-0.45, 0.4, -1], LEAN),
    })),
    gear: (body) => [
      mat,
      ...pulley(ANCHOR),
      ...stirrup(camera, body, 'L', ANCHOR, band),
      ...stirrup(camera, body, 'R', ANCHOR, band),
    ],
  },
  { camera, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'kneeL', on: 'mat' },
    { point: 'kneeR', on: 'mat' },
  ],
  holds: [
    { hand: 'L', what: 'handleL' },
    { hand: 'R', what: 'handleR' },
  ],
}
