import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { plyoBox } from '../equipment/furniture'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// The left foot, nearest to the viewer, does the work: first up, last down. The hips come over it
// before the right foot leaves the floor, so that foot has nothing left to push.
const TOP = 0.395
type Foot = [x: number, z: number, heel: number]
const FLOOR: Foot = [-0.12, 0, 0]
const ON_LEFT: Foot = [-0.55, TOP, 0]
const pose = (
  t: number,
  hip: [number, number],
  lean: number,
  left: Foot,
  right: Foot,
  /** How far the right arm is forward. */
  swing = 0,
): Key => {
  const arm = (forward: number, side: 1 | -1): V3 => [
    0.009 * lean + 0.02 + 0.14 * forward,
    side * 0.25,
    -0.51 + 0.07 * Math.max(0, forward),
  ]
  return {
    t,
    hip: [hip[0], 0, hip[1]],
    pelvis: { pitch: lean * 0.7 },
    chest: { pitch: lean },
    hands: { L: arm(-swing, 1), R: arm(swing, -1) },
    elbows: { L: [1, -0.4, 0], R: [1, 0.4, 0] },
    feet: { L: [left[0], -0.1, left[1]], R: [right[0], 0.1, right[1]] },
    toes: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
    heels: { L: left[2], R: right[2] },
    knees: { L: [-1, -0.08, 0], R: [-1, 0.08, 0] },
  }
}
const movement: Movement = {
  handsOnChest: true,
  onBall: ['L', 'R'],
  keys: [
    pose(0, [-0.02, 0.9], 0, FLOOR, FLOOR),
    pose(0.024, [-0.015, 0.899], 1, [-0.125, 0.05, 12], FLOOR, 0.1),
    pose(0.056, [0, 0.9], 3, [-0.18, 0.3, 25], FLOOR, 0.4),
    pose(0.1, [-0.02, 0.9], 8, [-0.4, 0.5, 5], FLOOR, 0.8),
    pose(0.144, [-0.08, 0.89], 16, ON_LEFT, FLOOR, 1),
    // Over the working foot, then up.
    pose(0.208, [-0.21, 0.885], 26, ON_LEFT, [-0.12, 0, 26], 0.8),
    pose(0.264, [-0.34, 1.02], 22, ON_LEFT, [-0.13, 0.2, 40], 0.4),
    pose(0.32, [-0.42, 1.2], 11, ON_LEFT, [-0.27, 0.46, 25], 0.1),
    pose(0.376, [-0.45, 1.295], 2, ON_LEFT, ON_LEFT),
    pose(0.424, [-0.45, 1.295], 2, ON_LEFT, ON_LEFT),
    // Down again, slowly, with the weight on the box until the right foot stands.
    pose(0.544, [-0.42, 1.19], 12, ON_LEFT, [-0.28, 0.46, 20], 0.1),
    pose(0.68, [-0.33, 1.02], 22, ON_LEFT, [-0.12, 0.2, 35], 0.4),
    pose(0.8, [-0.2, 0.89], 24, ON_LEFT, [-0.12, 0, 22], 0.8),
    pose(0.848, [-0.08, 0.89], 14, ON_LEFT, FLOOR, 0.9),
    pose(0.892, [-0.03, 0.9], 6, [-0.4, 0.49, 5], FLOOR, 0.6),
    pose(0.936, [-0.01, 0.9], 2, [-0.18, 0.28, 22], FLOOR, 0.3),
    pose(0.972, [-0.015, 0.899], 1, [-0.125, 0.05, 10], FLOOR, 0.1),
  ],
  gear: () => [{ ...plyoBox(-0.55, 0.5, TOP), name: 'box' }],
}

export const scene = authored(movement, {
  camera: { yaw: 30, pitch: 9 },
  still: 0.248,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', on: 'box', from: 0.144, to: 0.848 },
    { point: 'footR', on: 'box', from: 0.376, to: 0.424 },
    { point: 'ballR', from: 0.8, to: 0.208 },
    { point: 'footR', from: 0.848, to: 0.144 },
    { point: 'footL', from: 0, to: 0 },
  ],
  holds: [],
}
