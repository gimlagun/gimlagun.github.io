import type { SceneChecks } from '../checks/types'
import { add, lerp, type Gear, type Side, type V3 } from '../body'
import { BAND, pulley, taut } from '../cables'
import { dense, ease } from '../keys'
import { layers, palm } from '../overhead'
import { squat, stance } from '../poses'
import { authored } from '../scene'

// The anchor is level with the chest and off to the right, on the far side. Both hands press the band
// straight ahead while it pulls them sideways, and neither the chest nor the hips turn.
const ANCHOR: V3 = [-0.24, 1.2, 1.25]
// From well to the front, or the anchor seems to be ahead instead of beside the body.
const camera = { yaw: 60, pitch: 10 }
const { inHand } = layers(camera)
const stand = squat({ on: stance({ width: 0.3, toesOut: 8 }), height: 0.905 })

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(36, (t) => {
      const pressed = ease(
        [
          [0.04, 0],
          [0.33, 1],
          [0.6, 1],
          [0.96, 0],
        ],
        t,
      )
      const [ahead, up] = [0.17 + 0.342 * pressed, -0.14 + 0.05 * pressed]
      return {
        ...stand,
        // One fist over the other around the end of the band.
        hands: { L: [ahead, 0.02, up + 0.03], R: [ahead, -0.02, up - 0.03] },
        elbows: { L: [0.3, -0.7, -1], R: [0.3, 0.7, -1] },
      }
    }),
    gear: (body) => {
      const middle = lerp(palm(body, 'L'), palm(body, 'R'), 0.5)
      const grip = (k: Side, up: number): Gear => ({
        ...inHand(body, k, { kind: 'rod', a: middle, b: add(middle, [0, 0, up]), r: 0.016 }),
        name: 'handle',
      })
      return [
        ...pulley(ANCHOR, [0, 0.06, 0]),
        ...taut(ANCHOR, middle, { name: 'band', r: BAND }),
        grip('L', 0.09),
        grip('R', -0.09),
      ]
    },
  },
  { camera, still: 0.45, reps: 1, shows: 'right' },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'handle' },
    { hand: 'R', what: 'handle' },
  ],
}
