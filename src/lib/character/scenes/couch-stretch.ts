import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bend, HIP, lerp, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense } from '../keys'
import { flat, spot } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, stretched } from '../stretches'

// The right knee on a cushion with its shin up the wall behind, the left foot flat in front. The hips stay
// low and forward while the chest comes up.
const [WALL, CUSHION] = [0.62, 0.04]
const { thigh, shin } = MANNEQUIN
const KNEE: V3 = [WALL - 0.12, HIP, CUSHION + 0.062]
const FOOT: V3 = add(KNEE, [0.07, 0, Math.sqrt(shin ** 2 - 0.07 ** 2)])
const front = flat(spot('L', -0.2, { out: 0.12, toesOut: 3 }))
const FORWARD: V3 = [-1, -0.06, 0]

const HOLD: Part = [0.44, 0.77]
export const scene = authored(
  {
    keys: dense(30, (t) => {
      const up = alive(stretched(t, [0.42, 0.78]), t, HOLD, 0.08)
      const angle = (34 - 9 * up) * RAD
      const hip: V3 = [KNEE[0] - thigh * Math.sin(angle), 0, KNEE[2] + thigh * Math.cos(angle)]
      const { mid: knee } = bend(add(hip, [0, -HIP, 0]), front.at, thigh, shin, FORWARD)
      const root = add(hip, [0, -HIP, 0])
      return {
        hip,
        pelvis: { pitch: 22 - 24 * up },
        chest: { pitch: 36 - 32 * up },
        face: { pitch: 18 - 16 * up },
        hands: {
          L: add(lerp(root, knee, 0.6), [0, -0.02, 0.105]),
          R: add(lerp(root, knee, 0.85), [0, 0.04, 0.1]),
        },
        elbows: { L: [0.8, -1, -0.2], R: [0.3, 1, 0] },
        feet: { L: front.at, R: FOOT },
        toes: { L: front.toes, R: [0.12, 0, 1] },
        instep: { L: front.instep, R: [1, 0, -0.12] },
        knees: { L: FORWARD, R: [-0.4, 0, -1] },
      }
    }),
    gear: () => [
      { ...wallPanel(WALL, -1, 1.5), name: 'wall' },
      {
        kind: 'box',
        min: [KNEE[0] - 0.16, HIP - 0.13, 0],
        max: [WALL, HIP + 0.13, CUSHION],
        tone: 'light',
        back: 3,
        name: 'cushion',
      },
    ],
  },
  { camera: { yaw: 28, pitch: 10 }, still: 0.6, shows: 'right', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'kneeR', on: 'cushion' },
    { point: 'ankleR', on: 'wall' },
    { point: 'handL', on: 'thighL' },
    { point: 'handR', on: 'thighL' },
  ],
  holds: [],
}
