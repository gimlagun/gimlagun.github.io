import { pedalling } from '@/lib/exerciseAnimations/pedalling'
import { betweenLegs } from '../bikes'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { stationaryBike } from '../equipment/machines'
import { animationOf, converted, type CharacterScene } from '../scene'

// The text asks for a stationary bike.
const riding = converted(
  {
    ...animationOf('bike-sprints'),
    // More keys than frames, or the pedals would cut the corners of their circle.
    keys: pedalling({ frames: 48, lean: [46, 5], hands: () => [-0.42, 0.98] }),
  },
  {
    camera: { yaw: 32, pitch: 8 },
    still: 0.2,
    hints: { handsOut: 0.21 },
  },
)
export const scene: CharacterScene = betweenLegs({
  ...riding,
  body: (t) => {
    const body = riding.body(t)
    return { ...body, gear: stationaryBike(body).map((item) => ({ ...item, name: 'bike' })) }
  },
})

export const checks: SceneChecks = { planted: [], holds: holding('bike'), quick: 16 }
