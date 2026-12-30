import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { cableBar, pinned, PULL, pulley } from '../cables'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { squat } from '../poses'
import { authored } from '../scene'

// Facing the low pulley and close to it, or the cable would give way at the start. The elbows stay at the
// sides while the bar goes from the thighs to the chest.
const PULLEY: V3 = [-0.4, 0, 0.12]
const LEAN = 2
const [LONG, CURLED] = [14, 142]
const camera = { yaw: 34, pitch: 8 }
const stand = squat({ on: FEET, lean: LEAN })

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => ({
      ...stand,
      ...pinned(LONG + (CURLED - LONG) * ease(PULL, t), {
        upper: 9,
        apart: [0.21, 0.235],
        lean: LEAN,
      }),
    })),
    gear: (body) => [...pulley(PULLEY, [-0.4, 0, 0]), ...cableBar(camera, body, PULLEY)],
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
