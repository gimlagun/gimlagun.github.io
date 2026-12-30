import type { SceneChecks } from '../checks/types'
import { RAD } from '../body'
import { dense, ease } from '../keys'
import { along, pairOfDumbbells, pressing, standing, type Reach } from '../overhead'
import { authored } from '../scene'

// Upper arms out to the sides at shoulder height and still while the forearms turn up from level to
// upright. Then the press, and the same way back.
const FORE = 0.26
const ELBOW = 0.168 + 0.28
const turned = (degrees: number): Reach => [
  0.02 + FORE * Math.cos(degrees * RAD),
  ELBOW - 0.002,
  FORE * Math.sin(degrees * RAD),
]
const PATH: [number, Reach][] = [
  [0, turned(90)],
  [0.55, [0.02, 0.36, 0.43]],
  [1, [0.005, 0.205, 0.537]],
]
const camera = { yaw: 52, pitch: 10 }
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(48, (t) => {
      const angle = ease(
        [
          [0.03, 0],
          [0.25, 90],
          [0.72, 90],
          [0.97, 0],
        ],
        t,
      )
      const up = ease(
        [
          [0.24, 0],
          [0.43, 1],
          [0.51, 1],
          [0.73, 0],
        ],
        t,
      )
      const hands = up > 0 ? along(PATH, up) : turned(angle)
      return { ...standing(hands, { share: 0.1 }), ...pressing(hands, [0, 1, -0.5 * up]) }
    }),
    gear: pairOfDumbbells(camera),
  },
  { camera, still: 0.12, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
