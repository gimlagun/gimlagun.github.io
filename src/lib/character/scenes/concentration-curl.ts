import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, cross, frameOf, lerp, RAD, SHOULDER, sub, unit, type Body, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { CURL, dumbbellAt, seatBench } from '../curls'
import { dense, ease } from '../keys'
import { feet, flat, kneesOver, spine, stance } from '../poses'
import { authored } from '../scene'

// Legs apart, leaning forward. The back of the far upper arm rests against the inside of its own thigh,
// where the camera sees it between the legs, and the other hand on the other thigh.
const camera = { yaw: 58, pitch: 10 }
const hip: V3 = [0, 0, 0.565]
const [pelvis, chest] = [{ pitch: 42 }, { pitch: 60, roll: 15 }]
const spots = stance({ width: 0.56, toesOut: 24, x: -0.34 })
const on = { L: flat(spots.L), R: flat(spots.R) }
const neck = add(hip, spine(pelvis, chest))
const shoulder = add(neck, frameOf(chest).l, -SHOULDER)
const ELBOW: V3 = add(shoulder, unit([0.08, 0.045, -0.27]), MANNEQUIN.upperArm)
/** The back of the arm is against the thigh, so the forearm turns in from it: forward and to the middle. */
const IN: V3 = unit([-0.88, -0.48, 0])
/** The handle lies square to that. */
const HANDLE = cross(IN, [0, 0, 1])
const forearm = (angle: number): V3 =>
  add(
    add(ELBOW, IN, MANNEQUIN.forearm * Math.sin(angle)),
    [0, 0, -Math.cos(angle)],
    MANNEQUIN.forearm,
  )
const gripOf = ({ mid, end, tip }: Body['arms']['R']) =>
  add(lerp(end, tip, 0.6), cross(HANDLE, unit(sub(end, mid))), 0.02)

const KNEE = kneesOver(hip, pelvis, on)
const rest: V3 = [-0.37, -0.29, 0.6]

export const scene = authored(
  {
    keys: dense(36, (t) => {
      const angle = (4 + 118 * ease(CURL, t)) * RAD
      const hand = forearm(angle)
      return {
        hip,
        pelvis,
        chest,
        face: { pitch: 48 },
        ...feet(on),
        knees: KNEE,
        hands: { L: rest, R: hand },
        elbows: {
          L: [1, -0.5, 0.1],
          R: add(ELBOW, lerp(shoulder, hand, 0.5), -1),
        },
      }
    }),
    gear: (body) => [
      ...seatBench,
      ...dumbbellAt(camera, body, 'R', {
        grip: gripOf(body.arms.R),
        axis: HANDLE,
      }),
    ],
  },
  { camera, still: 0.38, reps: 1, shows: 'right' },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'hip', on: 'bench' },
    { point: 'elbowR', on: 'thighR' },
    { point: 'handL', on: 'thighL' },
  ],
  holds: [{ hand: 'R', what: 'dumbbellR' }],
}
