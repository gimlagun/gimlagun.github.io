import { BETWEEN_PADS, betweenPads } from '../hipMachine'
import { ease } from '../keys'

// Together against the pads, a pause, and slowly open to a mild stretch.
const open = (t: number) =>
  ease(
    [
      [0.03, 40],
      [0.34, 8],
      [0.5, 8],
      [0.96, 40],
    ],
    t,
  )
export const scene = betweenPads(open, 'inside', 0.42)
export const checks = BETWEEN_PADS
