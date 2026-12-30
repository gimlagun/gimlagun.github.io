import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { barInFront, equipped, squat, stance } from '../poses'

// From the top: the hips go back over upright shins, and the bar slides down the thighs to just below
// the knees. It never comes near the floor.
const on = stance({ width: 0.24, toesOut: 8 })
const hinge = (down: number): Pose => {
  const lean = 70 * down - 1
  const { f, u } = frameOf({ pitch: lean })
  const shoulders = -0.15 * down
  const bar = -0.102 + 0.024 * down
  // Soft knees: from hip to ankle.
  const leg = 0.824 - 0.034 * down
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - 0.46 * u[0]) ** 2)
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  // Just out of reach, so that the arms stay straight.
  const hand = (y: number): V3 => [bar, y, neck[2] - 0.56]
  return { ...stand, face: { pitch: lean * 0.7 }, hands: { L: hand(-0.245), R: hand(0.245) } }
}

const lifted = equipped(
  'romanian-deadlift',
  {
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
  },
  { camera: { yaw: 35, pitch: 8 }, still: 0.5, reps: 1 },
)

export const scene = barInFront(lifted)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
