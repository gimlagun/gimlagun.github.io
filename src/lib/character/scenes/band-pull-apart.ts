import type { SceneChecks } from '../checks/types'
import { RAD, SHOULDER } from '../body'
import { bandBetween, PULL } from '../cables'
import { dense, ease } from '../keys'
import { FEET, pressing } from '../overhead'
import { squat, turned } from '../poses'
import { authored } from '../scene'

// Straight arms at the height of the shoulders, from ahead to out at the sides, until the band is at the
// chest.
const REACH = 0.539
const camera = { yaw: 46, pitch: 14 }
const stand = squat({ on: FEET })
const onChest = { handsOnChest: true }

export const scene = authored(
  {
    ...onChest,
    grips: true,
    keys: dense(30, (t) => {
      const angle = (4 + 74 * ease(PULL, t)) * RAD
      const [ahead, out] = [Math.cos(angle), Math.sin(angle)]
      return {
        ...stand,
        ...pressing([REACH * ahead, SHOULDER + REACH * out, -0.03], [-out, ahead, -0.6]),
      }
    }).map((key) => turned(key, 90, onChest)),
    gear: (body) => bandBetween(camera, body, -0.12),
  },
  { camera, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'band' },
    { hand: 'R', what: 'band' },
  ],
}
