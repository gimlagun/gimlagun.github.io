import type { SceneChecks } from '../checks/types'
import { onBothBalls, ropeJump, withRope } from '../hops'
import { authored } from '../scene'

// Sixteen frames for a jump: ten in the air, 21 cm high, and six on the floor. The rope turns twice in that
// time and passes under the feet just after they leave the floor and just before they are back.
const LONG = 16
const JUMPS = 3
const CONTACT = 6
const APEX = 11
const movement = ropeJump({
  contact: CONTACT,
  flight: LONG - CONTACT,
  count: JUMPS,
  heels: { lands: 28, down: 3, leaves: 42, air: 30 },
  knees: { lands: 20, leaves: 16, air: 7 },
})

const jumps = withRope(authored(movement, { camera: { yaw: 36, pitch: 8 }, still: 6 / 48 }), {
  turn: (t) => (2 * (t * JUMPS * LONG - APEX)) / LONG + 0.02,
  reach: 1.06,
})

// One frame later than the landing, so that the highest rope is among the moments that size the picture.
const START = 1 / (JUMPS * LONG)
export const scene = { ...jumps, body: (t: number) => jumps.body((t + START) % 1) }

export const checks: SceneChecks = {
  planted: onBothBalls(JUMPS, 6 / LONG, 1 / LONG),
  holds: [
    { hand: 'L', what: 'handleL' },
    { hand: 'R', what: 'handleR' },
  ],
  quick: 24,
}
