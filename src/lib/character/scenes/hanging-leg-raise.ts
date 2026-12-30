import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, neckUnder, onPullUpBar } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.5

const movement: Movement = {
  keys: dense(48, (t) => {
    const up = ease(
      [
        [0.04, 0],
        [0.38, 1],
        [0.48, 1],
        [0.96, 0],
      ],
      t,
    )
    return hangFrom({
      // The shoulders and the hips go a little back while the legs are out in front.
      neck: neckUnder(WIDTH, 11.5 * up),
      chest: 4 * up,
      pelvis: -14 * up,
      face: 14 * up,
      width: WIDTH,
      legs: { thigh: 2 + 98 * up, knee: 4 },
    })
  }),
}

export const scene = onPullUpBar(movement, { camera: { yaw: 36, pitch: 6 }, still: 0.43, reps: 1 })

export const checks: SceneChecks = gripped
