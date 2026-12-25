import type { SceneChecks } from '../checks/types'
import { add, frameOf, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'
import type { CharacterScene } from '../scene'

// Feet wide and turned out, knees over them, hands inside the knees. The hips start lower and nearer
// to the bar than in the deadlift, so the chest is more upright and the bar travels less.
const FLOOR = 0.222
const TOP = 0.776
const BAR = -0.112
const on = stance({ width: 0.76, toesOut: 42 })
const pull = (bar: number): Pose => {
  const hinge = 1 - (1 - (TOP - bar) / (TOP - FLOOR)) ** 2.6
  const lean = 59 * hinge - 1
  const shoulders = -0.09 * hinge
  const { f, u } = frameOf({ pitch: lean })
  const arms = Math.sqrt(0.554 ** 2 - 0.047 ** 2 - (BAR - shoulders) ** 2)
  const height = bar + arms - 0.46 * u[2]
  const stand = squat({ on, height, lean, pelvis: lean, over: [(shoulders + 0.05) / -f[0], 0] })
  const neck = add(stand.hip, u, 0.46)
  // Just out of reach, so that the arms stay straight.
  const hand = (y: number): V3 => [BAR, y, neck[2] - arms - 0.01]
  return { ...stand, face: { pitch: lean * 0.6 }, hands: { L: hand(-0.215), R: hand(0.215) } }
}

const lifted = equipped(
  'sumo-deadlift',
  {
    grips: true,
    keys: dense(36, (t) =>
      pull(
        ease(
          [
            [0, FLOOR],
            [0.05, FLOOR],
            [0.43, TOP],
            [0.53, TOP],
            [0.95, FLOOR],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 52, pitch: 9 }, still: 0.1 },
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
