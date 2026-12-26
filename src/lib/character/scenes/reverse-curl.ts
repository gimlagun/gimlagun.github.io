import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { pinned } from '../cables'
import { CURL, curlBar } from '../curls'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { squat } from '../poses'
import { authored } from '../scene'

// Palms down: the bar hangs under the fists when the forearms are level. The wrists stay straight and the forearms.
// The elbows stay at the sides.
const [LONG, CURLED] = [17, 128]
const camera = { yaw: 60, pitch: 9 }
const stand = squat({ on: FEET })

export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(36, (t) => ({
      ...stand,
      ...pinned(LONG + (CURLED - LONG) * ease(CURL, t), {
        upper: 13,
        apart: [0.21, 0.215],
        lean: 0,
      }),
    })),
    gear: curlBar(camera, 'down'),
  },
  { camera, still: 0.24 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'elbowL', on: 'torso' },
    { point: 'elbowR', on: 'torso' },
  ],
  holds: holding('barbell'),
}
