import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, neckUnder, onPullUpBar, withShoulders } from '../hanging'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { heldDuring } from '../scene'

const WIDTH = 0.46

// A hold: only the breath, two times in the loop, and a slight sway.
const movement: Movement = {
  keys: dense(24, (t) => {
    const breath = (1 - Math.cos(4 * Math.PI * t)) / 2
    const sway = Math.sin(2 * Math.PI * t)
    const [x, , z] = neckUnder(WIDTH, 0.7 * sway)
    return hangFrom({
      // The shoulders are a little away from the ears.
      neck: [x, 0, z + 0.004 + 0.008 * breath],
      chest: 0.6 * sway - 1.5 * breath,
      pelvis: 0.6 * sway,
      width: WIDTH,
      face: 0,
      legs: { thigh: 4 - 1.2 * sway, knee: 10 },
    })
  }),
}

export const scene = onPullUpBar(movement, {
  adjust: withShoulders(WIDTH, (t) => 0.7 * Math.sin(2 * Math.PI * t)),
  camera: { yaw: 40, pitch: 6 },
  still: 0,
  parts: heldDuring([0, 1], 8),
})

export const checks: SceneChecks = gripped
