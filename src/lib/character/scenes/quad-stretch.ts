import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense } from '../keys'
import { flat, spot } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, palmsOn, stretched } from '../stretches'

// Tall on the right leg with the right hand on a wall. The left hand, nearest to the viewer, holds that ankle
// and brings the heel to the glute, with the knees side by side.
const WALL = -0.5
const hip: V3 = [0, 0, 0.91]
const stand = flat(spot('R', -0.1, { out: HIP, toesOut: 0 }))

const HOLD: Part = [0.36, 0.75]
const standing = authored(
  {
    keys: dense(30, (t) => {
      const close = alive(stretched(t), t, HOLD, 0.12)
      const thigh = (-7 + 10 * close) * RAD
      const shin = (46 - 17 * close) * RAD
      const knee = add([0, -HIP, hip[2]], [Math.sin(thigh), 0, -Math.cos(thigh)], MANNEQUIN.thigh)
      const up: V3 = [Math.sin(shin), 0, Math.cos(shin)]
      const front: V3 = [Math.cos(shin), 0, -Math.sin(shin)]
      const ankle = add(knee, up, MANNEQUIN.shin - 0.001)
      return {
        hip,
        pelvis: { pitch: -2 * close },
        chest: { pitch: 1 },
        feet: { L: ankle, R: stand.at },
        toes: { L: add(front, up, 1.3), R: stand.toes },
        instep: { L: add(front, up, -0.6), R: stand.instep },
        knees: { L: [-1, 0, -0.6], R: [-1, 0, 0] },
        // Round the front of the ankle.
        hands: {
          L: add(add(add(ankle, front, 0.04), up, -0.03), [0, -0.06, 0]),
          R: [WALL + 0.045, 0.2, 1.24],
        },
        elbows: { L: [1, -2, 0], R: [0, 0.6, -1] },
      }
    }),
    gear: () => [{ ...wallPanel(WALL, 1, 1.75), name: 'wall' }],
  },
  { camera: { yaw: 30, pitch: 8 }, still: 0.5, shows: 'left', parts: heldDuring(HOLD, 4) },
)
export const scene = palmsOn(standing, ['R'])

export const checks: SceneChecks = {
  planted: [{ point: 'footR' }, { point: 'handR', on: 'wall' }, { point: 'handL', on: 'shinL' }],
  holds: [],
  touching: [
    // The arm reaches back close to the side.
    { parts: ['torso', 'upperL'], upTo: 4 },
    { parts: ['handL', 'shinL'], upTo: 5 },
    { parts: ['handL', 'shoeL'], upTo: 6 },
    // The forearm lies along the heel that it holds.
    { parts: ['foreL', 'shoeL'], upTo: 5 },
  ],
}
