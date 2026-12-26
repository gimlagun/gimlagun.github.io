import { BETWEEN_PADS, betweenPads } from '../hipMachine'
import { ease } from '../keys'

// Apart against the pads, a pause, and slowly back without letting the plates touch.
const open = (t: number) =>
  ease(
    [
      [0.03, 5],
      [0.34, 38],
      [0.5, 38],
      [0.96, 5],
    ],
    t,
  )
export const scene = betweenPads(open, 'outside', 0.42)
export const checks = BETWEEN_PADS
