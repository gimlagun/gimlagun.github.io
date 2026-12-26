import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { withWrists } from '../curls'
import { dense, ease } from '../keys'
import { feet, onLaces, sides, SPINE, type Pose } from '../poses'
import { authored } from '../scene'

// On hands and knees. Half of the loop the palms are down with the fingers ahead, and the shoulders rock
// past the wrists and back. Then the hands turn over: their backs on the floor, the fingers toward the
// knees, and a smaller rock.
const WIDE = 0.18
const HAND: V3 = [-0.45, WIDE, 0.045]
const KNEE = 0.068
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.0015
const REACH = Math.sqrt(ARM ** 2 - (WIDE - SHOULDER) ** 2)

/** The way of the arms, in degrees: 0 is upright and above 0 has the shoulders ahead of the wrists. */
const rock = (t: number) =>
  ease(
    [
      [0.02, -10],
      [0.19, 11],
      [0.23, 11],
      [0.4, -10],
      [0.52, 8],
      [0.68, -3],
      [0.72, -3],
      [0.88, 8],
    ],
    t,
  )
/** 0 with the hands on the floor, 1 with both in the air. */
const air = (t: number) =>
  ease(
    [
      [0, 0],
      [0.4, 0],
      [0.46, 1],
      [0.52, 0],
      [0.88, 0],
      [0.94, 1],
    ],
    t,
  )
/** Degrees that the fingers have turned: down past the wrist and back toward the knees. */
const turnedOver = (t: number) =>
  ease(
    [
      [0, 0],
      [0.42, 0],
      [0.5, 180],
      [0.9, 180],
      [0.98, 0],
    ],
    t,
  )

/** The knees stay, the back stays long and the hips give way. */
function pose(t: number): Pose {
  const [angle, up] = [rock(t) * RAD, air(t)]
  // In the air the body sits back a little, so that its weight is over the knees.
  const neck: V3 = [
    HAND[0] - REACH * Math.sin(angle) + 0.13 * up,
    0,
    HAND[2] + REACH * Math.cos(angle) + 0.06 * up,
  ]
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
    hands: sides((side) => [HAND[0] + 0.02 * up, side * HAND[1], HAND[2] + 0.13 * up]),
    elbows: sides((side) => [1, side * 0.4, 0]),
  }
}

export const scene = withWrists(
  authored({ keys: dense(72, pose) }, { camera: { yaw: 26, pitch: 14 }, still: 0.21 }),
  (_, t) => {
    const angle = turnedOver(t) * RAD
    return { way: [-Math.cos(angle), 0, -Math.sin(angle)] }
  },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', from: 0, to: 0.4 },
    { point: 'handR', from: 0, to: 0.4 },
    { point: 'handL', from: 0.53, to: 0.87 },
    { point: 'handR', from: 0.53, to: 0.87 },
    { point: 'kneeL' },
    { point: 'kneeR' },
    { point: 'ankleL' },
    { point: 'ankleR' },
  ],
  holds: [],
}
