import type { SceneChecks } from '../checks/types'
import { add, frameOf, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Pose } from '../poses'
import { equipped, squat, stance } from '../poses'
import type { CharacterScene } from '../scene'

// The top half of the deadlift: the same path of the bar, from pins just below the knees. The
// mannequin has no pins. Here two low stands hold them, between the hands and the plates.
const PINS = 0.43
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
            [0, PINS],
            [0.06, PINS],
            [0.42, TOP],
            [0.55, TOP],
            [0.94, PINS],
          ],
          t,
        ),
      ),
    ),
  },
  { camera: { yaw: 35, pitch: 8 }, still: 0.1 },
)
export const scene: CharacterScene = {
  ...lifted,
  body: (t) => {
    const body = lifted.body(t)
    return { ...body, gear: [...rack, ...(body.gear ?? [])] }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
