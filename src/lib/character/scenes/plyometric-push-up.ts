import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { plantedPressUp, pressUp } from './push-up'

const pose = pressUp()
/** The highest that the body flies, as a share of the way down, and how much of it the hands follow. */
const FLIGHT = 0.36
const HANDS = 0.13
/** The hands leave and meet the floor just before the elbows are straight. */
const BENT = 0.08

const [BOTTOM, OFF, ON, SOFT] = [0.35, 0.52, 0.68, 0.76]
const inAir = (t: number) => {
  const u = (t - OFF) / (ON - OFF)
  return u > 0 && u < 1 ? 4 * u * (1 - u) : 0
}
/** Down with control, a fast push, the flight, and a landing that the elbows take up. */
function down(t: number): number {
  if (t < BOTTOM)
    return ease(
      [
        [0.03, 0],
        [BOTTOM, 1],
      ],
      t,
    )
  if (t < OFF) return 1 - (1 - BENT) * ((t - BOTTOM) / (OFF - BOTTOM)) ** 1.55
  if (t < ON) return BENT - FLIGHT * inAir(t)
  if (t < SOFT) return 0.36 - (0.36 - BENT) * ((SOFT - t) / (SOFT - ON)) ** 2
  return ease(
    [
      [SOFT, 0.36],
      [0.93, 0],
    ],
    t,
  )
}

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(54, (t) => {
    const now = pose(down(t))
    const lifted = ([x, y, z]: V3): V3 => [x, y, z + HANDS * inAir(t)]
    return { ...now, hands: { L: lifted(now.hands.L), R: lifted(now.hands.R) } }
  }),
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.6, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', from: ON, to: OFF },
    { point: 'handR', from: ON, to: OFF },
    ...plantedPressUp.filter(({ point }) => point.startsWith('ball')),
  ],
  holds: [],
}
