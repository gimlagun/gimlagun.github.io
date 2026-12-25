import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { dense, ease } from '../keys'
import { along, pairOfDumbbells, pressing, type Reach } from '../overhead'
import { bothSides, feet, halfKneeling, rolling, spot } from '../poses'
import { authored } from '../scene'

// A press with the left foot in front. Then that leg goes back until both knees are down, and the right
// foot steps forward for the other side.
const PATH: [number, Reach][] = [
  [0, [0.07, 0.36, 0.06]],
  [0.5, [0.05, 0.345, 0.32]],
  [1, [0.005, 0.2, 0.538]],
]
const FRONT = -0.5
const BEHIND = 0.46
const TOES = 68
/** Where a foot is on its way from in front, 0, to behind, 1. */
const foot = (k: 'L' | 'R', way: number) =>
  rolling(
    spot(k, FRONT + (BEHIND - FRONT) * way, {
      z: 0.05 * Math.sin(Math.PI * way),
      out: 0.11 - 0.02 * way + 0.1 * Math.sin(Math.PI * way),
      toesOut: 0,
    }),
    TOES * Math.min(1, way * 1.6),
  )
const knee = (side: 1 | -1, way: number): V3 => [
  -1,
  side * 0.5 * Math.sin(Math.PI * way),
  0.3 - 1.3 * way,
]
const camera = { yaw: 46, pitch: 8 }
export const scene = authored(
  bothSides({
    handsOnChest: true,
    grips: true,
    onBall: ['L', 'R'],
    keys: dense(
      48,
      (t) => {
        const up = ease(
          [
            [0.01, 0],
            [0.125, 1],
            [0.165, 1],
            [0.325, 0],
          ],
          t,
        )
        const left = ease(
          [
            [0.33, 0],
            [0.415, 1],
          ],
          t,
        )
        const right = ease(
          [
            [0.415, 1],
            [0.498, 0],
          ],
          t,
        )
        const hands = along(PATH, up)
        return {
          ...halfKneeling(),
          face: {},
          ...feet({ L: foot('L', t < 0.33 ? 0 : left), R: foot('R', t < 0.415 ? 1 : right) }),
          knees: {
            L: knee(-1, t < 0.33 ? 0 : left),
            R: knee(1, t < 0.415 ? 1 : right),
          },
          ...pressing(hands, [0.3, 1, -1 + 0.6 * up]),
        }
      },
      0.5,
    ),
    gear: pairOfDumbbells(camera),
  }),
  { camera, still: 0.15 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 0, to: 0.33 },
    { point: 'kneeR', from: 0, to: 0.41 },
    { point: 'ballR', from: 0, to: 0.41 },
    { point: 'footR', from: 0.5, to: 0.83 },
    { point: 'kneeL', from: 0.5, to: 0.91 },
    { point: 'ballL', from: 0.5, to: 0.91 },
  ],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
