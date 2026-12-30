import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, onPullUpBar, pullUp } from '../hanging'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'

const WIDTH = 0.44
const place = pullUp({ width: WIDTH, grip: 'under', high: 0.06, back: 0.15 })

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
      grip: 'under',
      // A narrow grip with the palms to the face: the elbows stay in front.
      elbows: [-1, 0.25, -1],
      face: -8 * up,
      legs: { thigh: 3 - 3 * up, knee: 12 + 14 * up },
    })
  }),
}

export const scene = onPullUpBar(movement, {
  grip: 'under',
  camera: { yaw: 70, pitch: 6 },
  still: 0.44,
  reps: 1,
})

export const checks: SceneChecks = gripped
