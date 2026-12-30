import type { SceneChecks } from '../checks/types'
import { add, frameOf } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'

// The hinge of the Romanian deadlift, with a band from under the feet across the upper back. The
// hands keep it at the shoulders.
const on = stance({ width: 0.24, toesOut: 8 })
const hinge = (down: number): Pose => {
  const lean = 70 * down
  const { f, u } = frameOf({ pitch: lean })
  const shoulders = -0.17 * down
  // Soft knees: from hip to ankle.
  const leg = 0.824 - 0.03 * down
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - 0.46 * u[0]) ** 2)
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  const hand = (side: 1 | -1) => add(add(add(neck, f, 0.15), u, -0.04), [0, side * 0.2, 0])
  const elbow = (side: 1 | -1) => add(add([0, side * 0.55, 0], u, -1), f, -0.2)
  return {
    ...stand,
    face: { pitch: lean * 0.7 },
    hands: { L: hand(-1), R: hand(1) },
    elbows: { L: elbow(-1), R: elbow(1) },
  }
}

export const scene = equipped(
  'good-morning',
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

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'body band' },
    { hand: 'R', what: 'body band' },
  ],
}
