import { lerp, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, type Reach } from '../overhead'
import { flat, spot } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, palmsOn } from '../stretches'

// On the right leg, with the sole of the left foot against the inside of that thigh and the knee out to the side.
// The joined hands go from the chest to overhead and come back; the hips stay level over the foot.
const stand = flat(spot('R', -0.1, { out: 0.05, toesOut: 2 }))
const PATH: [number, Reach][] = [
  [0, [0.2, 0.03, -0.13]],
  [0.5, [0.24, 0.03, 0.2]],
  [1, [0.03, 0.03, 0.505]],
]

const HOLD: Part = [0.38, 0.73]
const balancing = authored(
  {
    handsOnChest: true,
    keys: dense(48, (t) => {
      const up = alive(
        ease(
          [
            [0.1, 0],
            [0.36, 1],
            [0.74, 1],
            [0.98, 0],
          ],
          t,
        ),
        t,
        HOLD,
        0.03,
      )
      const [forward, out, high] = along(PATH, up)
      const elbow = (side: 1 | -1): V3 => lerp([0, side * 0.8, -1], [0, side, 0], up)
      return {
        hip: [0, 0, 0.908],
        pelvis: {},
        chest: {},
        feet: { L: [0, -0.095, 0.685], R: stand.at },
        toes: { L: [-0.12, 0.04, -1], R: stand.toes },
        instep: { L: [0, -1, 0], R: stand.instep },
        knees: { L: [-0.4, -1, 0], R: [-1, 0, 0] },
        hands: { L: [forward, out, high], R: [forward, -out, high] },
        elbows: { L: elbow(-1), R: elbow(1) },
      }
    }),
  },
  { camera: { yaw: 68, pitch: 6 }, still: 0.5, shows: 'right', parts: heldDuring(HOLD, 4) },
)
export const scene = palmsOn(balancing, ['L', 'R'])

export const checks: SceneChecks = {
  planted: [{ point: 'footR' }],
  holds: [],
  touching: [
    { parts: ['handL', 'handR'], upTo: 3 },
    { parts: ['shoeL', 'thighR'], upTo: 2 },
  ],
}
