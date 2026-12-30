import type { SceneChecks } from '../checks/types'
import { onBothBalls, ropeJump, withRope } from '../hops'
import { authored } from '../scene'

// Twelve frames for a jump: eight in the air, 14 cm high, and four on the floor. The rope turns twice in that
// time and passes under the feet just after they leave the floor and just before they are back.
const LONG = 12
const JUMPS = 4
const CONTACT = 4
const APEX = 8
const movement = ropeJump({
  contact: CONTACT,
  flight: LONG - CONTACT,
  count: JUMPS,
  heels: { lands: 28, leaves: 30, air: 14 },
  knees: { lands: 15, down: 26, leaves: 12, air: 7 },
})

export const scene = withRope(
  authored(movement, { camera: { yaw: 36, pitch: 8 }, still: 5 / 48, reps: 4 }),
  {
    turn: (t) => (2 * (t * JUMPS * LONG - APEX)) / LONG + 0.02,
    reach: 1.047,
  },
)

export const checks: SceneChecks = {
  planted: onBothBalls(JUMPS, CONTACT / LONG),
  holds: [
    { hand: 'L', what: 'handleL' },
    { hand: 'R', what: 'handleR' },
  ],
  quick: 24,
}
