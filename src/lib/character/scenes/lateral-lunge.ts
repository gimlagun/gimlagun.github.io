import type { SceneChecks } from '../checks/types'
import { add, frameOf, lerp, type V3 } from '../body'
import { dumbbell } from '../equipment/weights'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Facing the viewer, feet together: a wide step to the left, the hips back over that foot, and back. The
// other foot stays flat. A dumbbell held at the chest weighs against the hips behind.
const HOME: V3 = [-0.27, -0.1, 0]
const OUT = 0.7
const key = (
  t: number,
  [x, y, z]: V3,
  lean: number,
  [out, up, heel]: [out: number, up: number, heel: number],
): Key => {
  const { u } = frameOf({ yaw: 90, pitch: lean })
  return {
    t,
    hip: [x, y, z],
    pelvis: { yaw: 90, pitch: lean * 0.8 },
    chest: { yaw: 90, pitch: lean },
    face: { yaw: 90, pitch: lean * 0.4 },
    hands: { L: [0.18, 0.065, -0.03], R: [0.18, -0.065, -0.03] },
    elbows: { L: add([0.55, 0, 0], u, -1), R: add([-0.55, 0, 0], u, -1) },
    feet: { L: [out, -0.1, up], R: HOME },
    toes: { L: [0.18, -1, 0], R: [-0.18, -1, 0] },
    heels: { L: heel, R: 0 },
    knees: { L: [0.18, -1, 0], R: [-0.18, -1, 0] },
  }
}
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  onBall: ['L', 'R'],
  keys: [
    key(0, [-0.17, 0, 0.9], 2, [-0.07, 0, 0]),
    key(0.05, [-0.14, 0, 0.89], 4, [0.06, 0.05, 14]),
    key(0.13, [0.03, 0.03, 0.83], 12, [0.4, 0.06, 6]),
    key(0.21, [0.24, 0.07, 0.73], 21, [OUT, 0, 0]),
    key(0.42, [0.5, 0.17, 0.5], 36, [OUT, 0, 0]),
    key(0.5, [0.5, 0.17, 0.5], 36, [OUT, 0, 0]),
    key(0.7, [0.27, 0.08, 0.72], 22, [OUT, 0, 0]),
    key(0.78, [0.08, 0.03, 0.82], 12, [0.45, 0.06, 8]),
    key(0.87, [-0.12, 0, 0.88], 4, [0.08, 0.05, 12]),
    key(0.94, [-0.17, 0, 0.9], 2, [-0.07, 0, 0]),
  ],
  gear: ({ arms: { L, R } }) =>
    dumbbell(add(lerp(L.end, R.end, 0.5), [0, -0.02, -0.09]), [0, 0, 1]).map((item) => ({
      ...item,
      name: 'dumbbell',
    })),
}

export const scene = authored(movement, {
  camera: { yaw: 20, pitch: 9 },
  still: 0.46,
  reps: 1,
  shows: 'left',
})

export const checks: SceneChecks = {
  planted: [{ point: 'footR' }, { point: 'footL', from: 0.21, to: 0.7 }],
  holds: [
    { hand: 'L', what: 'dumbbell' },
    { hand: 'R', what: 'dumbbell' },
  ],
}
