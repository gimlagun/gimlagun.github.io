import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, neckUnder, onPullUpBar, withShoulders } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.5
/** From the shoulders at the ears to the shoulders pulled down: how far the ribs are above the usual
 * place between the shoulder joints. */
const LOOSE = -0.055
const PULLED = 0.035
const [x, , z] = neckUnder(WIDTH)

const movement: Movement = {
  keys: dense(36, (t) => {
    const pull = ease(
      [
        [0.04, 0],
        [0.3, 1],
        [0.58, 1],
        [0.96, 0],
      ],
      t,
    )
    return hangFrom({
      neck: [x + 0.02 * pull, 0, z + LOOSE + (PULLED - LOOSE) * pull],
      // The chest opens a little as the blades come together.
      chest: -7 * pull,
      pelvis: 0,
      width: WIDTH,
      face: 0,
      legs: { thigh: 3, knee: 12 },
    })
  }),
}

export const scene = onPullUpBar(movement, {
  adjust: withShoulders(WIDTH),
  camera: { yaw: 48, pitch: 6 },
  still: 0.44,
  reps: 1,
})

export const checks: SceneChecks = gripped
