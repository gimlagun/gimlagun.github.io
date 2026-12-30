import type { SceneChecks } from '../checks/types'
import { dense, ease, prone, wings } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// The hands reach out near the floor and lift as the elbows come to the ribs.
const movement: Movement = {
  keys: dense(18, (t) => {
    const pull = ease(
      [
        [0, 0],
        [0.4, 1],
        [0.6, 1],
      ],
      t,
    )
    return { ...prone, hands: wings(10 + 62 * pull, 0.53 - 0.33 * pull, 0.09 + 0.12 * pull) }
  }),
}

export const scene = authored(movement, { camera: { yaw: 22, pitch: 38 }, still: 0.5, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'kneeL' }, { point: 'kneeR' }],
  holds: [],
}
