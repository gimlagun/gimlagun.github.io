import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { cableBar, pinned, PULL, pulley } from '../cables'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { squat } from '../poses'
import { authored } from '../scene'

// Close to the high pulley. The upper arms stay at the sides and only the forearms turn, until the arms
// are straight.
const PULLEY: V3 = [-0.5, 0, 2.05]
const LEAN = 8
const [BENT, STRAIGHT] = [122, 9]
const camera = { yaw: 34, pitch: 8 }
const stand = squat({ on: FEET, height: 0.905, lean: LEAN })

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => ({
      ...stand,
      face: { pitch: 2 },
      ...pinned(BENT + (STRAIGHT - BENT) * ease(PULL, t), {
        upper: 6,
        apart: [0.208, 0.23],
        lean: LEAN,
      }),
    })),
    gear: (body) => [...pulley(PULLEY), ...cableBar(camera, body, PULLEY)],
  },
  { camera, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'elbowL', on: 'torso' },
    { point: 'elbowR', on: 'torso' },
  ],
  holds: [
    { hand: 'L', what: 'bar' },
    { hand: 'R', what: 'bar' },
  ],
}
