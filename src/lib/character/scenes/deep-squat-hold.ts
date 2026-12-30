import type { SceneChecks } from '../checks/types'
import { clasped, squats, stance } from '../poses'
import { authored } from '../scene'

// Down as far as the legs fold, heels on the floor, elbows between the knees. The hips sink and rise a
// little with each breath.
export const scene = authored(
  {
    handsOnChest: true,
    keys: squats({
      on: stance({ width: 0.32, toesOut: 24 }),
      height: 0.3,
      lean: 28,
      over: [0, 0],
      tempo: [
        [0.02, 0],
        [0.25, 1],
        [0.36, 0.96],
        [0.48, 1],
        [0.59, 0.96],
        [0.71, 1],
        [0.95, 0],
      ],
      hands: (down) => ({
        ...clasped(0.27 + 0.13 * down, -0.14 + 0.14 * down, 0.075 - 0.02 * down),
        elbows: { L: [0, -0.7 + 0.6 * down, -1], R: [0, 0.7 - 0.6 * down, -1] },
      }),
    }),
  },
  {
    camera: { yaw: 35, pitch: 9 },
    still: 0.48,
    parts: { enter: [0, 0.25], work: [0.25, 0.71], exit: [0.71, 1], workSeconds: 8 },
  },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'handL', on: 'handR' }],
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 6 }],
}
