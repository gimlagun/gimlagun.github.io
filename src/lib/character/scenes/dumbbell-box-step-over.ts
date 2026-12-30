import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { holding } from '../checks/lying'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { bothSides, dumbbells } from '../poses'
import { authored } from '../scene'

// Facing the viewer. The left foot leads over the box, and the second half of the loop goes back the
// same way with the right one. The weight is over a foot before the other one leaves.
const TOP = 0.3
const HALF = 0.21
type Foot = [x: number, z: number, heel: number]
const [START_L, START_R]: [Foot, Foot] = [
  [-0.33, 0, 0],
  [-0.53, 0, 0],
]
const [TOP_L, TOP_R]: [Foot, Foot] = [
  [0.1, TOP, 0],
  [-0.1, TOP, 0],
]
const END_L: Foot = [0.53, 0, 0]
const pose = (
  t: number,
  [x, z]: [number, number],
  lean: number,
  left: Foot,
  right: Foot,
  y = 0.045,
): Key => ({
  t: t / 2,
  hip: [x, y + lean * 0.0035, z],
  pelvis: { yaw: 90, pitch: lean * 0.7 },
  chest: { yaw: 90, pitch: lean },
  face: { yaw: 90, pitch: lean * 0.6 },
  // A little behind the thighs, which come up and out past the weights.
  hands: { L: [0.009 * lean - 0.07, 0.315, -0.49], R: [0.009 * lean - 0.07, -0.315, -0.49] },
  elbows: { L: [0.4, 1, 0], R: [-0.4, 1, 0] },
  feet: { L: [left[0], -0.06, left[1]], R: [right[0], -0.06, right[1]] } as Record<'L' | 'R', V3>,
  toes: { L: [0.09, -1, 0], R: [-0.09, -1, 0] },
  heels: { L: left[2], R: right[2] },
  knees: { L: [0.09, -1, 0], R: [-0.09, -1, 0] },
})
const movement: Movement = bothSides(
  {
    handsOnChest: true,
    grips: true,
    onBall: ['L', 'R'],
    keys: [
      pose(0, [-0.43, 0.905], 0, START_L, START_R),
      pose(0.05, [-0.45, 0.9], 2, START_L, START_R),
      pose(0.12, [-0.47, 0.895], 6, [-0.3, 0.26, 18], START_R),
      pose(0.18, [-0.42, 0.89], 10, [-0.08, 0.41, 8], START_R),
      pose(0.24, [-0.33, 0.885], 14, TOP_L, START_R),
      // Over the leading foot, then up.
      pose(0.31, [-0.12, 0.93], 17, TOP_L, [-0.53, 0, 30]),
      pose(0.37, [0.0, 1.02], 13, TOP_L, [-0.44, 0.24, 30]),
      pose(0.43, [0.03, 1.13], 6, TOP_L, [-0.24, 0.4, 12]),
      pose(0.49, [0, 1.2], 1, TOP_L, TOP_R),
      pose(0.54, [-0.03, 1.2], 1, TOP_L, TOP_R),
      // Down on the far side, held back by the other leg.
      pose(0.61, [-0.03, 1.13], 7, [0.3, 0.36, 14], TOP_R),
      pose(0.68, [0.04, 1.0], 13, [0.47, 0.18, 12], TOP_R),
      pose(0.75, [0.17, 0.86], 16, END_L, TOP_R),
      pose(0.82, [0.36, 0.88], 11, END_L, [-0.07, TOP, 25]),
      pose(0.88, [0.45, 0.89], 6, END_L, [0.1, 0.42, 16]),
      pose(0.94, [0.46, 0.895], 2, END_L, [0.29, 0.24, 14]),
    ],
    gear: (body) => [{ ...plyoBox(0, HALF * 2, TOP), name: 'box' }, ...dumbbells([0, 1, 0])(body)],
  },
  90,
)

export const scene = authored(movement, { camera: { yaw: 14, pitch: 10 }, still: 0.16, reps: 2 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', on: 'box', from: 0.12, to: 0.27 },
    { point: 'footR', on: 'box', from: 0.245, to: 0.375 },
    { point: 'footL', from: 0.375, to: 0.5 },
    { point: 'footR', from: 0, to: 0.12 },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
}
