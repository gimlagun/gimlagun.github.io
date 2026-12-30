import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, dot, HIP, lerp, RAD, unit, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, flat, spot, type Foot } from '../poses'
import { authored } from '../scene'

// On the right leg, with the right hand on a rail. The left knee, nearest to the viewer, comes up in
// front, opens to the side, goes behind and comes back past the standing leg. The hips stay still.
const hip: V3 = [0, 0, 0.905]
const root = add(hip, [0, -HIP, 0])
const standing = flat(spot('R', -0.09, { out: 0.06 }))

/** The thigh `flexed` forward and `open` to the side, and the shin hanging back from it. */
function lifted(turn: number) {
  const flexed = (34 + 48 * Math.cos(turn - 0.45)) * RAD
  const open = (26 + 31 * Math.sin(turn - 0.35)) * RAD
  const thigh: V3 = [
    -Math.cos(open) * Math.sin(flexed),
    -Math.sin(open),
    -Math.cos(open) * Math.cos(flexed),
  ]
  const shin = unit([0.6 - 0.45 * Math.cos(turn), 0, -1])
  const ankle = add(add(root, thigh, MANNEQUIN.thigh), shin, MANNEQUIN.shin)
  const ahead: V3 = [-1, 0, 0]
  // Relaxed: the toes hang a little.
  const toes = unit(add(add(ahead, shin, -dot(ahead, shin)), shin, 0.35))
  const foot: Foot = { at: ankle, toes, instep: add([0, 0, 0], shin, -1), heel: 0, ankle }
  return { thigh, foot }
}

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const { thigh, foot } = lifted((t - 0.2) * 2 * Math.PI)
    return {
      hip,
      pelvis: {},
      chest: {},
      ...feet({ L: foot, R: standing }),
      knees: { L: thigh, R: [-1, 0, 0] },
      hands: { L: add(hip, [-0.01, -0.2, 0.12]), R: [-0.14, 0.4, 0.98] },
      elbows: { L: [0.7, -1, 0], R: [1, 0.5, 0] },
    }
  }),
  gear: ({ arms }): Gear[] => {
    const [, y, z] = lerp(arms.R.end, arms.R.tip, 0.5)
    const rod = (a: V3, b: V3): Gear => ({ kind: 'rod', a, b, r: 0.02, name: 'rail' })
    return [
      rod([-0.5, y, z], [0.3, y, z]),
      rod([-0.5, y, 0], [-0.5, y, z]),
      rod([0.3, y, 0], [0.3, y, z]),
    ]
  },
}

export const scene = authored(movement, {
  camera: { yaw: 40, pitch: 10 },
  still: 0.45,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [{ point: 'footR' }, { point: 'handL', on: 'torso' }],
  holds: [{ hand: 'R', what: 'rail' }],
}
