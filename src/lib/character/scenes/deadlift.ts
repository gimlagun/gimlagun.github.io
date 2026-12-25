import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'

// The pose follows from the height of the bar, which goes straight up and down against the legs. The
// back keeps its lean until the bar is past the knees, so that they are out of its way.
const FLOOR = 0.222
const TOP = 0.829
const BAR = -0.102
const on = stance({ width: 0.24, toesOut: 8 })
const pull = (bar: number): Pose => {
  const hinge = 1 - (1 - (TOP - bar) / (TOP - FLOOR)) ** 4.2
  const lean = 62 * hinge - 1
  const shoulders = -0.125 * hinge
  const { f, u } = frameOf({ pitch: lean })
  const arms = Math.sqrt(0.554 ** 2 - 0.077 ** 2 - (BAR - shoulders) ** 2)
  const height = bar + arms - 0.46 * u[2]
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  // Just out of reach, so that the arms stay straight.
  const hand = (y: number): V3 => [BAR, y, neck[2] - arms - 0.01]
  return { ...stand, face: { pitch: lean * 0.6 }, hands: { L: hand(-0.245), R: hand(0.245) } }
}

export const scene = equipped(
  'deadlift',
  {
    grips: true,
    keys: dense(36, (t) =>
      pull(
        ease(
          [
            [0, FLOOR],
            [0.05, FLOOR],
            [0.47, TOP],
            [0.58, TOP],
            [0.95, FLOOR],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 35, pitch: 8 }, still: 0.12 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
