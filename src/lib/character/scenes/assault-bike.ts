import type { Vec2 } from '@/lib/exerciseAnimation'
import { AIR_BIKE_LEVER_PIVOT, pedalling } from '@/lib/exerciseAnimations/pedalling'
import { betweenLegs } from '../bikes'
import { RAD } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { animationOf, converted } from '../scene'

// Sitting tall, with longer levers than the mannequin's: each handle goes forward when the pedal on its side
// comes up.
const LEVER = 0.85
const grip = (tilt: number): Vec2 => [
  AIR_BIKE_LEVER_PIVOT[0] + LEVER * Math.sin(tilt * RAD),
  AIR_BIKE_LEVER_PIVOT[1] + LEVER * Math.cos(tilt * RAD),
]

export const scene = betweenLegs(
  converted(
    {
      ...animationOf('assault-bike'),
      keys: pedalling({
        frames: 24,
        lean: [16, 10],
        hands: (angle) => ({
          L: grip(20 - 8 * Math.cos(angle)),
          R: grip(20 + 8 * Math.cos(angle)),
        }),
      }),
    },
    { camera: { yaw: 34, pitch: 8 }, still: 0.04, hints: { handsOut: 0.23 } },
  ),
)

export const checks: SceneChecks = { planted: [], holds: holding('airBike') }
