import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, heldBarbell, PRESS, pressing, standing, type Reach } from '../overhead'
import { authored } from '../scene'

// From the collarbones straight up: the trunk leans back a little to let the bar pass the face, and
// comes under it again at the top.
const PATH: [number, Reach][] = [
  [0, [0.135, 0.225, 0.03]],
  [0.35, [0.172, 0.235, 0.18]],
  [0.65, [0.135, 0.238, 0.34]],
  [1, [0.005, 0.228, 0.536]],
]
const camera = { yaw: 56, pitch: 8 }
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const up = ease(PRESS, t)
      const lean = -3 * (1 - up) - 6 * Math.sin(Math.PI * up)
      const hands = along(PATH, up)
      return {
        ...standing(hands, { lean }),
        ...pressing(hands, [0.25 + 0.6 * up, 0.25 + 0.7 * up, -1 + 0.4 * up], lean),
      }
    }),
    gear: heldBarbell(camera),
  },
  { camera, still: 0.46, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
