import type { SceneChecks } from '../checks/types'
import { add, dot, lerp, unit, type Side, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Key } from '../perform'
import { bothSides } from '../poses'
import { authored } from '../scene'

// Facing the viewer: down over the left leg, through the middle, down over the right one. The other
// leg stays straight and turns on its heel until the toes point up.
const HIP_JOINT = 0.09
const LEG = 0.824
const TOP = 0.79
const ANKLE = 0.085
/** From the middle to each ankle, so that both legs are straight at the top. */
const WIDE = HIP_JOINT + Math.sqrt(LEG ** 2 - (TOP - ANKLE) ** 2)

/** A foot with its heel on the floor. `up` is 0 when it is flat and 1 with the toes up. */
function foot(side: Side, up: number): { ankle: V3; toes: V3; instep: V3 } {
  const out = side === 'L' ? 1 : -1
  const flat = unit([0.4 * out, -1, 0])
  const toes = unit(lerp(flat, unit([0.45 * out, -0.35, 0.86]), up))
  const top = lerp([0, 0, 1], unit([-0.85 * out, 0, 0.5]), up)
  const instep = unit(add(top, toes, -dot(top, toes)))
  const heel = add([WIDE * out, 0, 0.01 + 0.03 * up * (1 - up)], flat, -0.06)
  return { ankle: add(add(heel, toes, 0.06), instep, 0.075), toes, instep }
}

/** Over the left leg. */
const over = (t: number): Omit<Key, 't'> => {
  const depth = ease(
    [
      [0, 0],
      [0.2, 1],
      [0.27, 1],
      [0.47, 0],
    ],
    t,
  )
  const [left, right] = [foot('L', 0), foot('R', depth)]
  const [y, z] = [0.14 * depth, TOP - 0.42 * depth]
  // As far to the side as the straight leg allows.
  const [ankleX, ankleY, ankleZ] = right.ankle
  const across = Math.sqrt(LEG ** 2 - (z - ankleZ) ** 2 - (y - ankleY) ** 2)
  return {
    hip: [ankleX + across + HIP_JOINT, y, z],
    pelvis: { yaw: 90, pitch: 30 * depth },
    chest: { yaw: 90, pitch: 2 + 34 * depth },
    face: { yaw: 90, pitch: 14 * depth },
    hands: { L: [0.3, 0.075, 0.06 * depth - 0.09], R: [0.3, -0.075, 0.06 * depth - 0.09] },
    elbows: { L: [0.7, 0, -1], R: [-0.7, 0, -1] },
    feet: { L: left.ankle, R: right.ankle },
    toes: { L: left.toes, R: right.toes },
    instep: { L: left.instep, R: right.instep },
    knees: { L: [0.5, -1, 0.2 * depth], R: [-0.5, -1, 0.2 * depth] },
  }
}
const movement = bothSides({ handsOnChest: true, keys: dense(24, over, 0.5) }, 90)

export const scene = authored(movement, {
  camera: { yaw: 12, pitch: 9 },
  still: 0.235,
  reps: 2,
  shows: 'both',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 0.97, to: 0.5 },
    { point: 'footR', from: 0.47, to: 0 },
    { point: 'heelL' },
    { point: 'heelR' },
    { point: 'handL', on: 'handR' },
  ],
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 6 }],
}
