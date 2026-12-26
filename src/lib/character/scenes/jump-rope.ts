import type { SceneChecks } from '../checks/types'
import { onBothBalls, ropeJump, withRope } from '../hops'
import { authored } from '../scene'

// Ten frames for a jump and a turn of the rope, 144 in a minute. The feet are up for four of them,
// 3.5 cm high, and the rope passes in the middle of that.
const LONG = 10
const JUMPS = 5
const CONTACT = 6
/** When the rope is under the middle of the feet, a little behind the hands. */
const PASS = 8
const UNDER = 0.522
const movement = ropeJump({
  contact: CONTACT,
  flight: LONG - CONTACT,
  count: JUMPS,
  heels: { lands: 28, leaves: 32, air: 14 },
  knees: { lands: 14, down: 22, leaves: 10, air: 12 },
})

export const scene = withRope(
  authored(movement, { camera: { yaw: 36, pitch: 8 }, still: 4 / 50 }),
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
