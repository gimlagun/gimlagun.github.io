import type { SceneChecks } from '../checks/types'
import { add, frameOf, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'
import type { CharacterScene } from '../scene'

// The top half of the deadlift: the same path of the bar, from pins just below the knees. The
// mannequin has no pins. Here two low stands hold them, between the hands and the plates.
const PINS = 0.43
/** How low the bar lies on them: 0 is standing and 1 the floor. */
const LOW = 0.57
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

// Behind the feet, where they hide nothing.
const POST = 0.32
const rack = [-0.44, 0.44].flatMap((y): Gear[] => {
  const pin = PINS - 0.014 - 0.018
  return [
    { kind: 'rod', a: [POST, y, 0.02], b: [POST, y, 0.52], r: 0.022, tone: 'light', name: 'rack' },
    { kind: 'rod', a: [POST, y, pin], b: [-0.2, y, pin], r: 0.018, tone: 'light', name: 'rack' },
    {
      kind: 'rod',
      a: [POST + 0.12, y, 0.022],
      b: [-0.15, y, 0.022],
      r: 0.022,
      tone: 'light',
      name: 'rack',
    },
  ]
})

const lifted = equipped(
  'rack-pull',
  {
    grips: true,
    keys: dense(36, (t) =>
      pull(
        ease(
          [
            [0, LOW],
            [0.06, LOW],
            [0.42, 0],
            [0.55, 0],
            [0.94, LOW],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 35, pitch: 8 }, still: 0.1 },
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
    return { ...body, gear: [...rack, ...(body.gear ?? []).flatMap(split)] }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
