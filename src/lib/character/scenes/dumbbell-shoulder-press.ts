import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, pairOfDumbbells, PRESS, pressing, standing, type Reach } from '../overhead'
import { authored } from '../scene'

// The elbows open to the sides under the weights, so the forearms start upright, and the dumbbells come
// together over the shoulders.
const PATH: [number, Reach][] = [
  [0, [0.07, 0.36, 0.06]],
  [0.5, [0.05, 0.345, 0.32]],
  [1, [0.005, 0.2, 0.538]],
]
const camera = { yaw: 52, pitch: 8 }
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const up = ease(PRESS, t)
      const hands = along(PATH, up)
      return { ...standing(hands, { share: 0.3 }), ...pressing(hands, [0.3, 1, -1 + 0.6 * up]) }
    }),
    gear: pairOfDumbbells(camera),
  },
  { camera, still: 0.02, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
