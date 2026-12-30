import { HIP, lerp, RAD, SHOULDER, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { allFours } from '../poses'
import { authored } from '../scene'

// The trunk stays still. The far arm and the near leg reach out.
const base = allFours()
const [NECK_X, NECK_Z] = [base.hands.R[0], 0.468 + 0.46 * Math.cos(77 * RAD)]
const [THIGH, SHIN] = [0.4, 0.43]
/** The height of an ankle with the laces on the floor. */
const LACES = base.feet.L[2]

/** The arm swings up ahead of the shoulder. */
const arm = (out: number): V3 => {
  const angle = 94 * out * RAD
  const reach = 0.526 + 0.011 * out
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
  keys: dense(30, (t) => {
    const out = ease(
      [
        [0.04, 0],
        [0.38, 1],
        [0.58, 1],
        [0.96, 0],
      ],
      t,
    )
    const { foot, toes, instep } = leg(out)
    return {
      ...base,
      face: { pitch: 68 },
      hands: { L: base.hands.L, R: arm(out) },
      elbows: { L: [1, -0.4, 0], R: unit(lerp([1, 0.4, 0], [0, 1, -0.6], out)) },
      feet: { L: foot, R: base.feet.R },
      toes: { L: toes, R: base.toes.R },
      instep: { L: instep, R: [0, 0, -1] },
      knees: [-0.6, 0, -1],
    }
  }),
}

export const scene = authored(movement, {
  camera: { yaw: 28, pitch: 24 },
  still: 0.48,
  reps: 1,
  shows: 'right',
})

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'kneeR' }, { point: 'ankleR' }],
  holds: [],
}
