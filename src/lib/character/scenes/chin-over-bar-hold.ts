import type { SceneChecks } from '../checks/types'
import { gripped, hangFrom, onPullUpBar, pullUp } from '../hanging'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { heldDuring } from '../scene'
import { breathing } from '../supports'

const WIDTH = 0.44
const place = pullUp({ width: WIDTH, grip: 'under', high: 0.06, back: 0.15 })

// The top of the chin-up. A hold: only the breath, two times in the loop, with which the body gives way a little.
const movement: Movement = {
  keys: dense(24, (t) => {
    const breath = breathing(t)
    return hangFrom({
      ...place(1 - 0.03 * breath),
      width: WIDTH,
      grip: 'under',
      elbows: [-1, 0.25, -1],
      face: -8,
      legs: { thigh: 1.5 * breath, knee: 26 },
    })
  }),
}

export const scene = onPullUpBar(movement, {
  grip: 'under',
  camera: { yaw: 70, pitch: 6 },
  still: 0,
  parts: heldDuring([0, 1], 8),
})

export const checks: SceneChecks = gripped
