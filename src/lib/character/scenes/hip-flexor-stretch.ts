import type { SceneChecks } from '../checks/types'
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bend, HIP, lerp, RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored, heldDuring, type Part } from '../scene'
import { alive } from '../stretches'

// Half-kneeling on the right knee. The hips travel forward on the arc of the back thigh while the
// pelvis tucks under and the chest stays tall.
const KNEE: V3 = [0.17, HIP, 0.068]
const FRONT_BALL: V3 = [-0.36, -0.12, 0]
const FRONT_ANKLE: V3 = add(FRONT_BALL, [0.1, 0, 0.085])
const FORWARD: V3 = [-1, -0.06, 0]

const HOLD: Part = [0.4, 0.7]
const movement: Movement = {
  onBall: ['L'],
  keys: dense(24, (t) => {
    const push = alive(
      ease(
        [
          [0, 0],
          [0.38, 1],
          [0.7, 1],
        ],
        t,
      ),
      t,
      HOLD,
    )
    const angle = (1 + 27 * push) * RAD
    const { thigh, shin } = MANNEQUIN
    const hip: V3 = [KNEE[0] - thigh * Math.sin(angle), 0, KNEE[2] + thigh * Math.cos(angle)]
    const root = add(hip, [0, -HIP, 0])
    const { mid: knee } = bend(root, FRONT_ANKLE, thigh, shin, FORWARD)
    return {
      hip,
      pelvis: { pitch: -7 * push },
      chest: { pitch: 2 },
      // Both hands on the front thigh, one behind the other.
      hands: {
        L: add(lerp(root, knee, 0.55), [0, -0.02, 0.107]),
        R: add(lerp(root, knee, 0.8), [0, 0.04, 0.1]),
      },
      elbows: { L: [0.8, -1, -0.2], R: [0.3, 1, 0] },
      feet: { L: FRONT_BALL, R: [KNEE[0] + shin, HIP, 0.055] },
      toes: { L: FORWARD, R: [1, 0, -0.25] },
      instep: { L: [0, 0, 1], R: [0, 0, -1] },
      knees: { L: FORWARD, R: [-1, 0, -1] },
    }
  }),
}

export const scene = authored(movement, {
  camera: { yaw: 32, pitch: 10 },
  still: 0.5,
  shows: 'right',
  parts: heldDuring(HOLD, 4),
})

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'kneeR' },
    { point: 'ankleR' },
    { point: 'handL', on: 'thighL' },
    { point: 'handR', on: 'thighL' },
  ],
  holds: [],
}
