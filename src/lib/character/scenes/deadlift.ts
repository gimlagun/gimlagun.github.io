import type { SceneChecks } from '../checks/types'
import { add, frameOf, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'
import type { CharacterScene } from '../scene'

// The bar goes straight up and down against the legs. From the floor the knees open while the back
// keeps its lean; past the knees the hips open. 0 is standing and 1 has the plates on the floor.
const BAR = -0.102
const on = stance({ width: 0.24, toesOut: 8 })
const pull = (low: number): Pose => {
  const hinge = 1 - (1 - Math.min(1, low / 0.7)) ** 2
  const lean = 68 * hinge - 1
  const shoulders = -0.125 * hinge
  const { f, u } = frameOf({ pitch: lean })
  // From hip to ankle.
  const leg = 0.824 - 0.034 * hinge - 0.204 * low ** 3
  const height = 0.085 + Math.sqrt(leg ** 2 - (shoulders - 0.46 * u[0]) ** 2)
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  // Just out of reach, so that the arms stay straight.
  const hand = (y: number): V3 => [BAR, y, neck[2] - 0.56]
  return { ...stand, face: { pitch: lean * 0.6 }, hands: { L: hand(-0.245), R: hand(0.245) } }
}

const lifted = equipped(
  'deadlift',
  {
    grips: true,
    keys: dense(36, (t) =>
      pull(
        ease(
          [
            [0, 1],
            [0.05, 1],
            [0.43, 0],
            [0.53, 0],
            [0.95, 1],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 35, pitch: 8 }, still: 0.12 },
)

// The bar is long, and by its middle it would be painted behind the near leg: the part between the
// hands is painted by itself, in front of the legs.
const GRIP = 0.29
const split = (item: Gear): Gear[] => {
  if (item.kind !== 'rod' || item.b[1] - item.a[1] < 1) return [item]
  const { a } = item
  const inner = (y: number): V3 => [a[0], y, a[2]]
  return [
    { ...item, b: inner(-GRIP) },
    { ...item, a: inner(-GRIP), b: inner(GRIP), back: -0.12 },
    { ...item, a: inner(GRIP) },
  ]
}
export const scene: CharacterScene = {
  ...lifted,
  body: (t) => {
    const body = lifted.body(t)
    return { ...body, gear: body.gear?.flatMap(split) }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
