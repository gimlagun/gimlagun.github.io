import { add, HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { feet, rolling, sides, spot } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, pikeOver, reachOf, reached } from '../stretches'

// From hands and knees, toes tucked, the hips go up and back over hands and toes that stay. First with bent
// knees and high heels; then the heels sink little by little.
const WRISTS: V3 = [-0.6, 0, 0.045]
const TUCKED = 80
const foot = (heel: number) =>
  sides((_, k) => rolling(spot(k, 0.29, { out: HIP, toesOut: 0 }), heel))
/** Hips over the knees, with the knees on the floor. */
const KNEELING: V3 = add(foot(TUCKED).L.ankle, [-0.4, HIP, 0])
KNEELING[2] = 0.46
const START = reachOf(KNEELING, WRISTS)

const HOLD: Part = [0.59, 0.76]
export const scene = authored(
  {
    fingers: [-1, 0, 0],
    onBall: ['L', 'R'],
    keys: dense(48, (t) => {
      const up = alive(
        ease(
          [
            [0.03, 0],
            [0.24, 1],
            [0.8, 1],
            [0.98, 0],
          ],
          t,
        ),
        t,
        HOLD,
        0.04,
      )
      const heel = ease(
        [
          [0.03, 80],
          [0.24, 36],
          [0.3, 36],
          [0.42, 16],
          [0.48, 16],
          [0.58, 3],
          [0.76, 3],
          [0.98, 80],
        ],
        t,
      )
      const on = foot(heel)
      // The knees straighten as the heels come down.
      const legs = 0.815 - 0.06 * Math.min(1, heel / 36)
      const [from, to] = [START, reachOf(pikeOver(WRISTS, on.L.ankle, legs), WRISTS)]
      const { hip, lean: pitch } = reached(
        {
          angle: from.angle + (to.angle - from.angle) * up,
          open: from.open + (to.open - from.open) * up,
        },
        WRISTS,
      )
      const lean = { pitch }
      return {
        hip,
        pelvis: lean,
        chest: lean,
        ...feet(on),
        knees: [-1, 0, -0.4],
        hands: sides((side) => [WRISTS[0], side * 0.2, WRISTS[2]]),
        elbows: sides((side) => [1, side * 0.6, 0]),
      }
    }),
  },
  { camera: { yaw: 28, pitch: 9 }, still: 0.66, parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'kneeL', from: 0.98, to: 0.03 },
  ],
  holds: [],
}
