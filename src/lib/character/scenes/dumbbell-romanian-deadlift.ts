import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import type { Pose } from '../poses'
import { dumbbells, squat, stance } from '../poses'
import { authored } from '../scene'

// The hinge of the Romanian deadlift, with a dumbbell across the front of each thigh.
const on = stance({ width: 0.24, toesOut: 8 })
const hinge = (down: number): Pose => {
  const lean = 70 * down - 1
  const { f, u } = frameOf({ pitch: lean })
  const shoulders = -0.17 * down
  const weights = -0.156 + 0.036 * down
  // Soft knees: from hip to ankle.
  const leg = 0.824 - 0.034 * down
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - 0.46 * u[0]) ** 2)
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  // Just out of reach, so that the arms stay straight.
  const hand = (y: number): V3 => [weights, y, neck[2] - 0.56]
  return { ...stand, face: { pitch: lean * 0.7 }, hands: { L: hand(-0.205), R: hand(0.205) } }
}
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) =>
    hinge(
      ease(
        [
          [0, 0],
          [0.47, 1],
          [0.55, 1],
          [0.95, 0],
        ],
        t,
      ),
    ),
  ),
  gear: dumbbells([0, 1, 0]),
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 8 }, still: 0.5, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
