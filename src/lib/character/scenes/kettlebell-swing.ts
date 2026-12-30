import type { SceneChecks } from '../checks/types'
import { add, frameOf, RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'

// The bell floats to chest height, falls, and passes between the legs as the hips go back. The hips
// snap forward first and the straight arms follow.
const on = stance({ width: 0.5, toesOut: 16 })
const swing = (lean: number, arms: number): Pose => {
  const down = lean / 52
  const { f, u } = frameOf({ pitch: lean })
  const shoulders = -0.13 * down
  // From hip to ankle, seen from the side.
  const leg = 0.808 - 0.075 * down
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - 0.46 * u[0]) ** 2)
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  // Straight down is 0 and forward 90. The arms are long in front of the chest. Lower down the narrow
  // grip bends them a little, clear of the ribs.
  const reach = 0.5 + 0.024 * Math.min(1, Math.max(0, (arms - 25) / 50))
  const [x, z] = [-reach * Math.sin(arms * RAD), -reach * Math.cos(arms * RAD)]
  const hand = (y: number): V3 => [neck[0] + x, y, neck[2] + z]
  return {
    ...stand,
    face: { pitch: lean * 0.6 },
    hands: { L: hand(-0.045), R: hand(0.045) },
    elbows: { L: [0.3, -1, 0], R: [0.3, 1, 0] },
  }
}

export const scene = equipped(
  'kettlebell-swing',
  {
    grips: true,
    keys: dense(36, (t) =>
      swing(
        ease(
          [
            [0, -2],
            [0.13, -2],
            [0.5, 52],
            [0.84, -2],
          ],
          t,
        ),
        ease(
          [
            [0, 82],
            [0.47, -26],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 40, pitch: 8 }, still: 0, reps: 1, start: 0.25 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'kettlebell' },
    { hand: 'R', what: 'kettlebell' },
  ],
}
