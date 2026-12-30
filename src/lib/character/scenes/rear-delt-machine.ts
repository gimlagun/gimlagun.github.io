import { ease } from '../keys'
import { FLY_CHECKS, flying, sweptAside } from '../raises'

// The other way round in the same machine: chest on the pad, handles at shoulder height, and the arms open
// until they are in line with the shoulders.
const [AHEAD, OPEN] = [2, 90]
const open = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.34, 1],
      [0.48, 1],
      [0.98, 0],
    ],
    t,
  )

export const scene = flying((t) => sweptAside(AHEAD + (OPEN - AHEAD) * open(t), { dip: 2 }), {
  chestPad: true,
  still: 0.4,
  reps: 1,
})

export const checks = FLY_CHECKS
