import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { cableRope, PULL, pulley } from '../cables'
import { dense, ease } from '../keys'
import { along, pressing, type Reach } from '../overhead'
import { squat, stance } from '../poses'
import { authored } from '../scene'

// The pulley at the height of the eyes. The rope comes to the forehead and opens on the way, until the
// fists are beside the ears and the elbows out at the height of the shoulders.
const PATH: [number, Reach][] = [
  [0, [0.511, 0.05, 0.12]],
  [0.5, [0.32, 0.15, 0.19]],
  [1, [0.1, 0.27, 0.2]],
]
const PULLEY: V3 = [-1.25, 0, 1.62]
// Leaning back a little against the pull.
const LEAN = -3
const camera = { yaw: 34, pitch: 18 }
const stand = squat({ on: stance({ stagger: 0.26, width: 0.24 }), lean: LEAN, height: 0.9 })

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const pulled = ease(PULL, t)
      return {
        ...stand,
        face: {},
        ...pressing(along(PATH, pulled), [-0.35 * pulled, 1, -0.45 + 0.2 * pulled], LEAN),
      }
    }),
    gear: (body) => [...pulley(PULLEY), ...cableRope(camera, body, PULLEY)],
  },
  { camera, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'rope' },
    { hand: 'R', what: 'rope' },
  ],
}
