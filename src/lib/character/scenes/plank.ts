import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { plank } from '../poses'
import { authored, heldDuring } from '../scene'
import { breathing } from '../supports'

// A hold: nothing moves but the breath, twice in the loop.
const pose = plank({ forearms: true, width: 0.34 })

export const scene = authored(
  {
    fingers: [-1, 0, 0],
    keys: dense(24, (t) => {
      const breath = breathing(t)
      const pitch = pose.chest.pitch ?? 0
      return { ...pose, chest: { pitch: pitch - 2 * breath }, face: { pitch: pitch - 14 } }
    }),
  },
  { camera: { yaw: 32, pitch: 12 }, still: 0, parts: heldDuring([0, 1], 8) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'elbowL' },
    { point: 'elbowR' },
    { point: 'handL' },
    { point: 'handR' },
    { point: 'ballL' },
    { point: 'ballR' },
  ],
  holds: [],
}
