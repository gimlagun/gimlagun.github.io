import type { SceneChecks } from '../checks/types'
import { onBothBalls, ropeJump, withRope } from '../hops'
import { authored } from '../scene'

// Twelve frames for a jump and a turn of the rope, 120 in a minute. The feet are up for four of them,
// 3.5 cm high, and the rope passes in the middle of that.
const LONG = 12
const JUMPS = 4
const CONTACT = 8
/** When the rope is under the middle of the feet, a little behind the hands. */
const PASS = 10
const UNDER = 0.522
const movement = ropeJump({
  contact: CONTACT,
  flight: LONG - CONTACT,
  count: JUMPS,
  heels: { lands: 26, down: 3, leaves: 34, air: 16 },
  knees: { lands: 16, leaves: 10, air: 13 },
})

export const scene = withRope(
  authored(movement, { camera: { yaw: 36, pitch: 8 }, still: 5 / 48 }),
  {
    turn: (t) => (t * JUMPS * LONG - PASS) / LONG + UNDER,
    reach: 1.02,
  },
)

export const checks: SceneChecks = {
  planted: onBothBalls(JUMPS, CONTACT / LONG),
  holds: [
    { hand: 'L', what: 'handleL' },
    { hand: 'R', what: 'handleR' },
  ],
  quick: 14,
}
