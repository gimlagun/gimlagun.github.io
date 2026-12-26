import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { atSides, squat, stance } from '../poses'
import { authored } from '../scene'
import { headFollows } from '../stretches'

// Standing tall with the arms relaxed. One ear sinks toward its shoulder, then the other; then the chin turns
// to one shoulder and to the other. The shoulders stay level and no hand pulls.
const stand = { ...squat({ on: stance({ width: 0.24, toesOut: 8 }) }), ...atSides() }

/** There, a hold and back, from one time to another. */
const held = (t: number, from: number) =>
  ease(
    [
      [0, 0],
      [from + 0.01, 0],
      [from + 0.08, 1],
      [from + 0.17, 1],
      [from + 0.24, 0],
      [1, 0],
    ],
    t,
  )

export const scene = headFollows(
  authored(
    {
      handsOnChest: true,
      keys: dense(80, (t) => ({
        ...stand,
        face: { roll: 32 * (held(t, 0) - held(t, 0.25)), yaw: 58 * (held(t, 0.5) - held(t, 0.75)) },
      })),
    },
    { camera: { yaw: 72, pitch: 6 }, still: 0.12 },
  ),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [],
}
