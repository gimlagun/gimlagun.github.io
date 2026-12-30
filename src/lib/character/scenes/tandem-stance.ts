import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { flat, kneesOver, onHips, spot, type Foot } from '../poses'
import { authored, heldDuring, type Part } from '../scene'

// From feet side by side, the left foot steps right in front of the right one, heel to toe on one line, and the
// weight settles between both. Only a small sway is left during the hold.
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.006
const back = flat(spot('R', -0.1, { out: 0, toesOut: 0 }))
const beside = flat(spot('L', -0.1, { out: 0.2, toesOut: 0 }))
const AHEAD: V3 = [-0.265, 0, back.ankle[2]]

const HOLD: Part = [0.3, 0.3 + 1 / 3]
export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(72, (t) => {
      const over = ease(
        [
          [0.01, 0],
          [0.08, 1],
          [0.9, 1],
          [0.99, 0],
        ],
        t,
      )
      const ahead = ease(
        [
          [0.04, 0],
          [0.17, 1],
          [0.81, 1],
          [0.94, 0],
        ],
        t,
      )
      // The foot passes the other one first and only then comes in to the line.
      const inward = ease(
        [
          [0.14, 0],
          [0.27, 1],
          [0.71, 1],
          [0.84, 0],
        ],
        t,
      )
      const settled = ease(
        [
          [0.1, 0],
          [0.23, 1],
          [0.75, 1],
          [0.88, 0],
        ],
        t,
      )
      const sway = settled * Math.sin(2 * Math.PI * 3 * t)
      const lift =
        0.06 *
        ease(
          [
            [0.04, 0],
            [0.12, 1],
            [0.19, 1],
            [0.27, 0],
            [0.71, 0],
            [0.79, 1],
            [0.86, 1],
            [0.94, 0],
          ],
          t,
        )
      const ankle: V3 = [AHEAD[0] * ahead, beside.ankle[1] * (1 - inward), AHEAD[2] + lift]
      const front: Foot = { ...beside, at: ankle, ankle }
      const [x, y] = [-0.13 * settled, -0.1 * (1 - over) + 0.006 * sway]
      const reach = ([ax, ay, az]: V3, side: 1 | -1) =>
        az + Math.sqrt(LEG ** 2 - (x - ax) ** 2 - (y + side * HIP - ay) ** 2)
      const hip: V3 = [x, y, Math.min(reach(back.ankle, 1), reach(ankle, -1))]
      const on = { L: front, R: back }
      return {
        hip,
        pelvis: {},
        chest: { roll: 0.8 * sway },
        feet: { L: front.at, R: back.at },
        toes: { L: front.toes, R: back.toes },
        instep: { L: front.instep, R: back.instep },
        knees: kneesOver(hip, {}, on),
        ...onHips,
      }
    }),
  },
  { camera: { yaw: 40, pitch: 10 }, still: 0.5, shows: 'left', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR' },
    { point: 'footL', from: 0.28, to: 0.7 },
    { point: 'handL', on: 'torso' },
    { point: 'handR', on: 'torso' },
  ],
  holds: [],
  // Heel to toe.
  touching: [{ parts: ['shoeL', 'shoeR'], upTo: 2 }],
}
