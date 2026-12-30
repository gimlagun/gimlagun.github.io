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
      neck: neckUnder(WIDTH, 9.5 * up),
      chest: 4 * up,
      pelvis: -26 * up,
      face: 16 * up,
      width: WIDTH,
      legs: { thigh: 2 + 128 * up, knee: 6 + 118 * up },
    })
  }),
}

export const scene = onPullUpBar(movement, { camera: { yaw: 36, pitch: 6 }, still: 0.43, reps: 1 })

export const checks: SceneChecks = gripped
