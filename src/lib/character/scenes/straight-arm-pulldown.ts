import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { cableBar, PULL, pulley } from '../cables'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { leaning, squat, swung } from '../poses'
import { authored } from '../scene'

// A step from the high pulley, hinged a little. The arms keep one soft bend and swing from the shoulders:
// from the height of the head, in line with the cable, down to the thighs.
const PULLEY: V3 = [-1.02, 0, 2.05]
const LEAN = 16
/** Degrees of the arms from hanging along the chest. */
const [HIGH, LOW] = [134, 21]
const camera = { yaw: 34, pitch: 8 }
const stand = squat({ on: FEET, height: 0.89, lean: LEAN, pelvis: 14 })

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(36, (t) => {
      const angle = HIGH + (LOW - HIGH) * ease(PULL, t)
      return {
        ...stand,
        face: { pitch: 4 },
        ...leaning(swung(angle, { reach: 0.531, out: 0.21 }), LEAN),
      }
    }),
    gear: (body) => [...pulley(PULLEY), ...cableBar(camera, body, PULLEY)],
  },
  { camera, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'bar' },
    { hand: 'R', what: 'bar' },
  ],
}
