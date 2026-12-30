import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'

// The bell stands on the floor between the feet, comes up between the knees and ends in front of the
// thighs. The knees open first, then the hips. 0 is standing and 1 has the bell on the floor.
const on = stance({ width: 0.38, toesOut: 14 })
const pull = (low: number): Pose => {
  const hinge = 1 - (1 - Math.min(1, low / 0.7)) ** 2
  const lean = 67 * hinge - 1
  const shoulders = -0.1 * hinge
  const bell = -0.17 + 0.11 * low
  const { f, u } = frameOf({ pitch: lean })
  // The narrow grip bends the arms a little, or they would go through the ribs when standing.
  const reach = 0.5395 - 0.031 * (1 - hinge)
  const arms = Math.sqrt(reach ** 2 - 0.123 ** 2 - (bell - shoulders) ** 2)
  // From hip to ankle, seen from the side.
  const leg = 0.816 - 0.034 * hinge - 0.2 * low ** 3
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - 0.46 * u[0]) ** 2)
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  const hand = (y: number): V3 => [bell, y, neck[2] - arms]
  return {
    ...stand,
    face: { pitch: lean * 0.6 },
    hands: { L: hand(-0.045), R: hand(0.045) },
    elbows: { L: [0.3, -1, 0], R: [0.3, 1, 0] },
  }
}

export const scene = equipped(
  'kettlebell-deadlift',
  {
    grips: true,
    keys: dense(36, (t) =>
      pull(
        ease(
          [
            [0, 1],
            [0.04, 1],
            [0.45, 0],
            [0.55, 0],
            [0.96, 1],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 42, pitch: 8 }, still: 0.12, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'kettlebell' },
    { hand: 'R', what: 'kettlebell' },
  ],
}
