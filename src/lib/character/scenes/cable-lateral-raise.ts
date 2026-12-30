import type { SceneChecks } from '../checks/types'
import { RAD, SHOULDER, unit, type V3 } from '../body'
import { PULL, pulley, stirrup } from '../cables'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { squat, turned } from '../poses'
import { authored } from '../scene'

// Facing the viewer, the low pulley by the right foot and the handle in the left hand. The cable crosses
// in front of the thighs and the arm goes up to the height of the shoulder, a little ahead of the body.
const PULLEY: V3 = [-0.85, -0.2, 0.12]
const REACH = 0.528
const camera = { yaw: 18, pitch: 8 }
const stand = squat({ on: FEET })
const onChest = { handsOnChest: true }

export const scene = authored(
  {
    ...onChest,
    grips: true,
    keys: dense(30, (t) => {
      const angle = (2 + 88 * ease(PULL, t)) * RAD
      const way = unit([0.27, Math.sin(angle), -Math.cos(angle)])
      return {
        ...stand,
        hands: {
          L: [REACH * way[0], SHOULDER + REACH * way[1], REACH * way[2]] as V3,
          // On the hip.
          R: [0.01, -0.2, -0.34] as V3,
        },
        elbows: { L: [1, -0.2, 0.2] as V3, R: [0.7, 1, 0] as V3 },
      }
    }).map((key) => turned(key, 90, onChest)),
    gear: (body) => [...pulley(PULLEY), ...stirrup(camera, body, 'L', PULLEY)],
  },
  { camera, still: 0.45, reps: 1, shows: 'left' },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'handR', on: 'torso' }],
  holds: [{ hand: 'L', what: 'handleL' }],
}
