import { ease } from '../keys'
import { FLY_CHECKS, flying, sweptAside } from '../raises'

// Back on the pad and the handles at chest height. The hands meet, stay together for a second and open
// slowly, no farther than the shoulders.
const [OPEN, CLOSED] = [84, -12.5]
const closed = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.3, 1],
      [0.55, 1],
      [0.98, 0],
    ],
    t,
  )

export const scene = flying((t) => sweptAside(OPEN + (CLOSED - OPEN) * closed(t), { dip: 12 }), {
  still: 0.42,
  reps: 1,
})

export const checks = FLY_CHECKS
