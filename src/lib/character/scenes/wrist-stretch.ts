import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, RAD, SHOULDER, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { withWrists } from '../curls'
import { dense, ease } from '../keys'
import { feet, onLaces, sides, SPINE, type Pose } from '../poses'
import { authored } from '../scene'

// On hands and knees. First the palms are down with the fingers ahead, and the shoulders rock past the
// wrists and back. Then the hands turn over one after the other, so that the other one always carries the
// body: their backs on the floor, the fingers toward the knees, and a smaller rock.
const WIDE = 0.18
const HAND: V3 = [-0.45, WIDE, 0.045]
const KNEE = 0.068
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.0015
const REACH = Math.sqrt(ARM ** 2 - (WIDE - SHOULDER) ** 2)

/** The way of the arms, in degrees: 0 is upright and above 0 has the shoulders ahead of the wrists. */
const rock = (t: number) =>
  ease(
    [
      [0.01, -10],
      [0.16, 11],
      [0.2, 11],
      [0.35, -10],
      [0.52, 8],
      [0.66, -3],
      [0.7, -3],
      [0.84, 8],
    ],
    t,
  )
/** When each hand leaves the floor to turn over, and to turn back. */
const LIFTS = { L: [0.35, 0.84], R: [0.44, 0.92] } as const
const LONG = 0.08
/** 0 with this hand on the floor, 1 at its highest. */
const air = (t: number, k: Side) => {
  const start = LIFTS[k].find((from) => t > from && t < from + LONG)
  return start === undefined ? 0 : Math.sin(((t - start) / LONG) * Math.PI) ** 2
}
/** Degrees that its fingers have turned: down past the wrist and back toward the knees. */
const turnedOver = (t: number, k: Side) => {
  const [over, back] = LIFTS[k]
  return ease(
    [
      [over + 0.015, 0],
      [over + LONG - 0.015, 180],
      [back + 0.015, 180],
      [back + LONG - 0.015, 0],
    ],
    t,
  )
}

/** The knees stay, the back stays long and the hips give way. */
function pose(t: number): Pose {
  const angle = rock(t) * RAD
  const neck: V3 = [HAND[0] - REACH * Math.sin(angle), 0, HAND[2] + REACH * Math.cos(angle)]
  const [x, z] = [neck[0], neck[2] - KNEE]
  const far = Math.hypot(x, z)
  const { thigh } = MANNEQUIN
  const inner = Math.acos((thigh ** 2 + far ** 2 - SPINE ** 2) / (2 * thigh * far))
  const way = Math.atan2(z, x) - inner
  const hip: V3 = [thigh * Math.cos(way), 0, KNEE + thigh * Math.sin(way)]
  const pitch = Math.atan2(hip[0] - neck[0], neck[2] - hip[2]) / RAD
  return {
    hip,
    pelvis: { pitch },
    chest: { pitch },
    face: { pitch: pitch - 14 },
    ...feet(sides((side) => onLaces({ ball: [0.53, side * HIP, 0], toward: 180 }))),
    knees: [-1, 0, -1],
    hands: sides((side, k) => [HAND[0], side * HAND[1], HAND[2] + 0.13 * air(t, k)]),
    elbows: sides((side) => [1, side * 0.4, 0]),
  }
}

export const scene = withWrists(
  authored(
    { keys: dense(120, pose) },
    {
      camera: { yaw: 26, pitch: 14 },
      still: 0.18,
      parts: {
        enter: [0, 0.01],
        work: [0.01, 0.35],
        then: [[0.52, 0.84]],
        exit: [0.84, 1],
        workSeconds: 3.4,
      },
    },
  ),
  (_, t, k) => {
    const angle = turnedOver(t, k) * RAD
    return { way: [-Math.cos(angle), 0, -Math.sin(angle)] }
  },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', from: 0, to: 0.35 },
    { point: 'handL', from: 0.43, to: 0.84 },
    { point: 'handL', from: 0.92, to: 1 },
    { point: 'handR', from: 0, to: 0.44 },
    { point: 'handR', from: 0.52, to: 0.92 },
    { point: 'kneeL' },
    { point: 'kneeR' },
    { point: 'ankleL' },
    { point: 'ankleR' },
  ],
  holds: [],
}
