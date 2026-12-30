import type { SceneChecks } from '../checks/types'
import { clasped, squats } from '../poses'
import { authored } from '../scene'

// The hands stay together in front of the chest and reach forward a little against the hips.
export const scene = authored(
  {
    handsOnChest: true,
    keys: squats({
      over: [0, 0],
      hands: (down) => clasped(0.27 + 0.05 * down, -0.14 + 0.08 * down),
    }),
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'handL', on: 'handR' }],
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 6 }],
}
