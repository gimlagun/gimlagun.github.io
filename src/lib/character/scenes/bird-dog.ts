import { HIP, lerp, RAD, SHOULDER, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { allFours, bothSides } from '../poses'
import { authored } from '../scene'

// The trunk stays still. First the far arm and the near leg reach out, then the other two.
const base = allFours()
const [NECK_X, NECK_Z] = [base.hands.R[0], 0.468 + 0.46 * Math.cos(77 * RAD)]
const [THIGH, SHIN] = [0.4, 0.43]
/** An ankle with the laces on the floor. */
const LACES = 0.04

/** The arm swings up ahead of the shoulder, hardly bent on the way. */
const arm = (out: number): V3 => {
  const angle = 94 * out * RAD
  const reach = 0.526 + 0.011 * out - 0.015 * Math.sin(Math.PI * out)
  const y = 0.18 + (SHOULDER + 0.02 - 0.18) * out
  return [NECK_X - reach * Math.sin(angle), y, NECK_Z - reach * Math.cos(angle)]
}
/** The thigh comes up behind while the knee straightens, so that the shin stays level. */
const leg = (out: number) => {
  const angle = 90 * out * RAD
  const foot: V3 = [
    THIGH * Math.sin(angle) + SHIN - 0.001,
    -HIP,
    LACES + (0.468 - LACES) * (1 - Math.cos(angle)),
  ]
  // The toes point back on the floor and down in the air.
  const turn = 80 * RAD * Math.max(0, Math.min(1, (out - 0.35) / 0.65))
  const toes: V3 = [Math.cos(turn), 0, -Math.sin(turn)]
  const instep: V3 = [-Math.sin(turn), 0, -Math.cos(turn)]
  return { foot, toes, instep }
}
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(
    30,
    (t) => {
      const out = ease(
        [
          [0.02, 0],
          [0.19, 1],
          [0.29, 1],
          [0.48, 0],
        ],
        t,
      )
      const { foot, toes, instep } = leg(out)
      const instepR = (base.instep as { R: V3 }).R
      return {
        ...base,
        face: { pitch: 68 },
        hands: { L: base.hands.L, R: arm(out) },
        elbows: { L: [1, -0.4, 0], R: unit(lerp([1, 0.4, 0], [0, 1, -0.6], out)) },
        feet: { L: foot, R: [base.feet.R[0], HIP, LACES] },
        toes: { L: toes, R: base.toes.R },
        instep: { L: instep, R: instepR },
        knees: [-0.6, 0, -1],
      }
    },
    0.5,
  ),
}

export const scene = authored(bothSides(movement), {
  camera: { yaw: 28, pitch: 24 },
  still: 0.24,
})

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', from: 0, to: 0.5 },
    { point: 'kneeR', from: 0, to: 0.5 },
    { point: 'ankleR', from: 0, to: 0.5 },
    { point: 'handR', from: 0.5, to: 1 },
    { point: 'kneeL', from: 0.5, to: 1 },
    { point: 'ankleL', from: 0.5, to: 1 },
  ],
  holds: [],
}
