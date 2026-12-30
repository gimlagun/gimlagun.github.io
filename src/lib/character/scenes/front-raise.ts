import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { RAD } from '../body'
import { dense } from '../keys'
import { FEET, type Reach } from '../overhead'
import { squat } from '../poses'
import { armAlong, armsOf, dumbbellsAcross, raisedBy } from '../raises'
import { authored } from '../scene'

// From in front of the thighs, palms to the body, straight ahead to the height of the shoulders. The body
// stays still.
const camera = { yaw: 36, pitch: 9 }
const stand = squat({ on: FEET })
const ahead = (angle: number, out: number): Reach => [
  Math.sin(angle * RAD),
  out,
  -Math.cos(angle * RAD),
]

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(36, (t) => {
      const angle = 13 + 72 * raisedBy(t)
      const arm = armAlong(ahead(angle, 0.06), ahead(angle + 11, -0.03))
      return { ...stand, ...armsOf(arm) }
    }),
    gear: dumbbellsAcross(camera, [0, 1, 0]),
  },
  { camera, still: 0.38, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
