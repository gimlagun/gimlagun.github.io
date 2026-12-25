import {
  add,
  lerp,
  RAD,
  SHOULDER,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { squat, stance, turned, type Pose } from '../poses'
import { authored } from '../scene'
import { besideArm } from './bench-press'

// Facing the viewer between two pulleys at shoulder height, one foot in front. The elbows keep one soft
// bend while the arms close, and the way back is slower.
const PULLEY: V3 = [1.08, 0.3, 1.36]
const SOFT = 0.52
const [OPEN, CLOSED] = [84, -10]
const body = squat({ on: stance({ width: 0.24, stagger: 0.34 }), lean: 6 })

const CAMERA = { yaw: 18, pitch: 12 }

/** A pulley on its post, the cable and the handle in the hand. */
function cable(k: Side, arm: Body['arms'][Side]): Gear[] {
  const pulley: V3 = [k === 'L' ? PULLEY[0] : -PULLEY[0], PULLEY[1], PULLEY[2]]
  const hand = lerp(arm.end, arm.tip, 0.4)
  const end = add(hand, unit(sub(pulley, hand)), 0.03)
  const piece = (from: number, to: number) => ({
    kind: 'rod' as const,
    a: lerp(pulley, end, from),
    b: lerp(pulley, end, to),
    r: 0.007,
    name: `cable${k}`,
  })
  const handle = {
    kind: 'rod' as const,
    a: add(hand, [0, 0, -0.065]),
    b: add(hand, [0, 0, 0.065]),
    r: 0.016,
    name: `handle${k}`,
  }
  return [
    {
      kind: 'rod',
      a: [pulley[0], pulley[1], 0],
      b: add(pulley, [0, 0, 1], 0.05),
      r: 0.03,
      name: 'column',
    },
    { kind: 'rod', a: pulley, b: pulley, r: 0.045, tone: 'light', name: 'column' },
    piece(0, 0.5),
    // The cable runs along the outside of the arm: that is in front of the near one.
    besideArm(piece(0.5, 1), arm, CAMERA, k === 'R'),
    besideArm(handle, arm, CAMERA),
  ]
}

const onChest = { handsOnChest: true }
const movement: Movement = {
  ...onChest,
  keys: dense(36, (t): Pose => {
    const hug = ease(
      [
        [0.02, 0],
        [0.4, 1],
        [0.48, 1],
        [0.97, 0],
      ],
      t,
    )
    const angle = (OPEN + (CLOSED - OPEN) * hug) * RAD
    const [out, ahead] = [Math.sin(angle), Math.cos(angle)]
    const hand = (side: 1 | -1): V3 => [SOFT * ahead, side * (SHOULDER + SOFT * out), -0.05]
    const pose = {
      ...body,
      hands: { L: hand(1), R: hand(-1) },
      elbows: { L: [out, -ahead, -0.35] as V3, R: [out, ahead, -0.35] as V3 },
    }
    return pose
  }).map((key) => turned(key, 90, onChest)),
  gear: ({ arms }) => [...cable('L', arms.L), ...cable('R', arms.R)],
}

export const scene = authored(movement, { camera: CAMERA, still: 0.2 })

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'handleL' },
    { hand: 'R', what: 'handleR' },
  ],
  // The cable ends at the handle.
  touching: [
    { parts: ['handL', 'cableL'], upTo: 5 },
    { parts: ['handR', 'cableR'], upTo: 5 },
  ],
}
