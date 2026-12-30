import type { V3 } from '../body'
import { lerp } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import { barInFront, equipped, sides, stance } from '../poses'
import { bentOver, elbowsBack, hangs, onTrunk, rowed } from '../rows'

// The trunk stays at 45 degrees. The bar hangs under the shoulders and comes to the lower ribs.
const GRIP = 0.26
const { neck, ...body } = bentOver(stance({ width: 0.26, toesOut: 8 }), {
  lean: 47,
  shoulders: -0.15,
  leg: 0.8,
})
const low: V3 = [neck[0], 0, neck[2] - hangs(GRIP)]
const high = onTrunk(neck, body.chest, { forward: 0.135, down: 0.29, out: 0 })

export const scene = barInFront(
  equipped(
    'barbell-row',
    {
      grips: true,
      keys: dense(36, (t) => {
        const [x, , z] = lerp(low, high, rowed(t))
        return {
          ...body,
          hands: sides((side) => [x, side * GRIP, z]),
          elbows: elbowsBack(body.chest),
        }
      }),
    },
    { camera: { yaw: 35, pitch: 8 }, still: 0.42, reps: 1 },
  ),
  0.31,
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('barbell'),
}
