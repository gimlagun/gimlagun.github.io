import type { SceneChecks } from '../checks/types'
import { lerp, type V3 } from '../body'
import { dumbbell } from '../equipment/weights'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Facing the viewer. The left foot stays; the right one goes back first and then across, behind the
// left heel, and comes home the same way.
const pose = (t: number, hip: V3, lean: number, right: V3, heel: number): Key => ({
  t,
  hip,
  pelvis: { yaw: 90, pitch: lean / 2 },
  chest: { yaw: 90, pitch: lean },
  // Straight down from the shoulders, whatever the lean.
  hands: { L: [0.009 * lean, 0.28, -0.515], R: [0.009 * lean, -0.28, -0.515] },
  elbows: { L: [0.4, 1, 0], R: [-0.4, 1, 0] },
  feet: { L: [0.11, -0.44, 0], R: right },
  toes: { L: [0.1, -1, 0], R: [-0.1, -1, 0] },
  heels: { L: 0, R: heel },
  knees: { L: [0.02, -1, 0], R: [-0.1, -1, -0.1] },
})
const HOME: V3 = [-0.11, -0.44, 0]
const BEHIND: V3 = [0.32, 0.36, 0]
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  onBall: ['L', 'R'],
  keys: [
    pose(0, [0, -0.34, 0.905], 0, HOME, 0),
    pose(0.1, [0.02, -0.31, 0.88], 2, [-0.11, -0.12, 0.07], 35),
    pose(0.18, [0.04, -0.22, 0.81], 5, [0.12, 0.23, 0.05], 48),
    pose(0.26, [0.04, -0.12, 0.7], 8, BEHIND, 50),
    pose(0.4, [0.03, 0, 0.49], 12, BEHIND, 60),
    pose(0.5, [0.03, 0, 0.49], 12, BEHIND, 60),
    pose(0.63, [0.04, -0.12, 0.69], 8, BEHIND, 60),
    pose(0.71, [0.04, -0.22, 0.81], 5, [0.1, 0.21, 0.06], 50),
    pose(0.79, [0.02, -0.31, 0.88], 2, [-0.11, -0.12, 0.07], 35),
    pose(0.9, [0, -0.34, 0.905], 0, HOME, 0),
  ],
  gear: ({ arms }) =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbell(lerp(arms[k].end, arms[k].tip, 0.5), [0, 1, 0]).map((item) => ({
        ...item,
        name: `dumbbell${k}`,
      })),
    ),
}

export const scene = authored(movement, {
  camera: { yaw: -10, pitch: 12 },
  still: 0.45,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'ballR', from: 0.26, to: 0.63 },
    { point: 'footR', from: 0.9, to: 0 },
  ],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
