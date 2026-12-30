import { add, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import { barInFront, equipped, sides, SPINE, squat, stance } from '../poses'
import { hangs, inFists, rowed } from '../rows'

// Standing. The bar goes up close to the body, from the thighs to the lower chest, and the elbows lead:
// they end higher than the hands and no higher than the shoulders.
const GRIP = 0.21
const body = squat({ on: stance({ width: 0.24, toesOut: 8 }) })
const neck = add(body.hip, [0, 0, 1], SPINE)
const FRONT = 0.135
const low: V3 = [neck[0] - FRONT, 0, neck[2] - hangs(GRIP, FRONT)]
const high: V3 = [neck[0] - 0.15, 0, neck[2] - 0.2]

// The near hand always covers the bar.
export const scene = inFists(
  barInFront(
    equipped(
      'upright-row',
      {
        grips: true,
        keys: dense(36, (t) => {
          const up = rowed(t)
          const x = low[0] + (high[0] - low[0]) * up
          const z = low[2] + (high[2] - low[2]) * up
          return {
            ...body,
            hands: sides((side) => [x, side * GRIP, z]),
            elbows: sides((side) => [0.25, side, 0.35]),
          }
        }),
      },
      { camera: { yaw: 57, pitch: 8 }, still: 0.42, reps: 1 },
    ),
    GRIP + 0.05,
  ),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('barbell'),
}
