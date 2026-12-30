import type { SceneChecks } from '../checks/types'
import { RAD } from '../body'
import { ARM, gripped, hangFrom, neckUnder, onPullUpBar } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { heldDuring, type Part } from '../scene'
import { breath } from '../stretches'

const WIDTH = 0.44
/** From the neck to the point of the body that stays under the bar. */
const BALANCE = 0.41

const HOLD: Part = [0.32, 0.6]
const movement: Movement = {
  keys: dense(48, (t) => {
    // From a hollow hang up to level, a hold, and slowly down.
    const up = ease(
      [
        [0.03, 0],
        [0.3, 1],
        [0.62, 1],
        [0.96, 0],
      ],
      t,
    )
    const lean = -90 * up
    const hollow = 1 - up
    return hangFrom({
      neck: neckUnder(WIDTH, Math.asin((BALANCE * Math.sin(-lean * RAD)) / ARM) / RAD),
      chest: lean + 3 * hollow + 2 * breath(t, ...HOLD, 1),
      pelvis: lean - 5 * hollow,
      face: lean + 14 * up,
      width: WIDTH,
      elbows: [1, 0.5, -0.5],
      legs: { thigh: -lean + 9 * hollow, knee: 4, point: 60 },
    })
  }),
}

export const scene = onPullUpBar(movement, {
  camera: { yaw: 28, pitch: 8 },
  still: 0.45,
  parts: heldDuring(HOLD, 4),
})

export const checks: SceneChecks = gripped
