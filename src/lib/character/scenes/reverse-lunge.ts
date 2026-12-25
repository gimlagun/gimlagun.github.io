import type { SceneChecks } from '../checks/types'
import { lerp } from '../body'
import { dumbbell } from '../equipment/weights'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// The left foot, nearest to the viewer, stays. The right one steps back onto its ball. The mannequin
// has no weights, but the instructions hang a dumbbell at each side.
type Foot = { x: number; z?: number; heel: number }
const pose = (t: number, x: number, z: number, lean: number, foot: Foot): Key => ({
  t,
  hip: [x, 0, z],
  pelvis: { pitch: lean / 2 },
  chest: { pitch: lean },
  // Straight down from the shoulders, whatever the lean.
  hands: { L: [0.009 * lean, 0.265, -0.52], R: [0.009 * lean, -0.265, -0.52] },
  elbows: { L: [1, -0.4, 0], R: [1, 0.4, 0] },
  feet: { L: [-0.47, -0.1, 0], R: [foot.x, 0.1, foot.z ?? 0] },
  toes: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
  heels: { L: 0, R: foot.heel },
  knees: { L: [-1, -0.08, 0], R: [-1, 0.08, -0.1] },
})
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  onBall: ['L', 'R'],
  keys: [
    pose(0, -0.37, 0.905, 0, { x: -0.47, heel: 0 }),
    pose(0.11, -0.33, 0.87, 2, { x: -0.12, z: 0.07, heel: 38 }),
    pose(0.22, -0.18, 0.765, 5, { x: 0.38, z: 0.02, heel: 48 }),
    pose(0.26, -0.13, 0.71, 6, { x: 0.43, heel: 48 }),
    pose(0.4, 0, 0.5, 9, { x: 0.43, heel: 60 }),
    pose(0.48, 0, 0.5, 9, { x: 0.43, heel: 60 }),
    pose(0.61, -0.12, 0.7, 7, { x: 0.43, heel: 62 }),
    pose(0.65, -0.17, 0.765, 6, { x: 0.38, z: 0.02, heel: 62 }),
    pose(0.76, -0.31, 0.875, 2, { x: -0.1, z: 0.07, heel: 38 }),
    pose(0.88, -0.37, 0.905, 0, { x: -0.47, heel: 0 }),
  ],
  gear: ({ arms }) =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbell(lerp(arms[k].end, arms[k].tip, 0.5), [1, 0, 0], true).map((item) => ({
        ...item,
        name: `dumbbell${k}`,
      })),
    ),
}

export const scene = authored(movement, { camera: { yaw: 32, pitch: 9 }, still: 0.44 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'ballR', from: 0.26, to: 0.61 },
    { point: 'footR', from: 0.88, to: 0 },
  ],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
