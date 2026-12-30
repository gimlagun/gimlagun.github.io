import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import { FEET } from '../overhead'
import { squat, turned } from '../poses'
import { armsOf, dumbbellsAcross, liftedAside, raisedBy } from '../raises'
import { authored } from '../scene'

// Facing the viewer. One soft bend in the elbows all along, and the elbows as high as the hands.
const camera = { yaw: 16, pitch: 8 }
const stand = squat({ on: FEET })
const onChest = { handsOnChest: true }

export const scene = authored(
  {
    ...onChest,
    grips: true,
    keys: dense(36, (t) => ({
      ...stand,
      ...armsOf(liftedAside(13 + 76 * raisedBy(t))),
    })).map((key) => turned(key, 90, onChest)),
    gear: dumbbellsAcross(camera, [0, -1, 0]),
  },
  { camera, still: 0.38, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
