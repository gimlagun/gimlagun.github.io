import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, onPullUpBar, pullUp } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.62
const place = pullUp({ width: WIDTH })

const movement: Movement = {
  keys: dense(48, (t) => {
    const up = ease(
      [
        [0.03, 0],
        [0.4, 1],
        [0.47, 1],
        [0.97, 0],
      ],
      t,
    )
    return hangFrom({
      ...place(up),
      width: WIDTH,
      // The elbows lead: out to the sides and then down to the ribs.
      elbows: [-0.35 + 0.25 * up, 0.8, -1],
      face: -8 * up,
      legs: { thigh: 3 - 3 * up, knee: 12 + 14 * up },
    })
  }),
}

export const scene = onPullUpBar(movement, { camera: { yaw: 48, pitch: 6 }, still: 0.44, reps: 1 })

export const checks: SceneChecks = gripped
