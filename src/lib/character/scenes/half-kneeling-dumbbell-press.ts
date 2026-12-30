import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, pairOfDumbbells, pressing, type Reach } from '../overhead'
import { halfKneeling } from '../poses'
import { authored } from '../scene'

// Left foot in front all loop long: the legs only change halfway through the set.
const PATH: [number, Reach][] = [
  [0, [0.07, 0.36, 0.06]],
  [0.5, [0.05, 0.345, 0.32]],
  [1, [0.005, 0.2, 0.538]],
]
const camera = { yaw: 46, pitch: 8 }

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(24, (t) => {
      const up = ease(
        [
          [0.03, 0],
          [0.38, 1],
          [0.48, 1],
          [0.95, 0],
        ],
        t,
      )
      return {
        ...halfKneeling(),
        face: {},
        ...pressing(along(PATH, up), [0.3, 1, -1 + 0.6 * up]),
      }
    }),
    gear: pairOfDumbbells(camera),
  },
  { camera, still: 0.43, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'kneeR' }, { point: 'ballR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
