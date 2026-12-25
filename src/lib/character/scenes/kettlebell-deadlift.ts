import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'

// The pose follows from the height of the grip. The bell stands on the floor between the feet, comes
// up between the knees and ends in front of the thighs.
const FLOOR = 0.222
const TOP = 0.882
const on = stance({ width: 0.38, toesOut: 14 })
const pull = (grip: number): Pose => {
  const low = (TOP - grip) / (TOP - FLOOR)
  const hinge = 1 - (1 - low) ** 3
  const lean = 60 * hinge - 1
  const shoulders = -0.1 * hinge
  const bell = -0.145 + 0.085 * low
  const { f, u } = frameOf({ pitch: lean })
  // The narrow grip bends the arms a little, or they would go through the ribs when standing.
  const reach = 0.5395 - 0.034 * (1 - hinge)
  const arms = Math.sqrt(reach ** 2 - 0.123 ** 2 - (bell - shoulders) ** 2)
  const height = grip + 0.01 + arms - 0.46 * u[2]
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
            [0, FLOOR],
            [0.04, FLOOR],
            [0.45, TOP],
            [0.55, TOP],
            [0.96, FLOOR],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 42, pitch: 8 }, still: 0.12 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'kettlebell' },
    { hand: 'R', what: 'kettlebell' },
  ],
}
