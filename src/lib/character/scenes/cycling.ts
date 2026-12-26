import { betweenLegs } from '../bikes'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { animationOf, converted } from '../scene'

export const scene = betweenLegs(
  converted(animationOf('cycling'), {
    camera: { yaw: 32, pitch: 8 },
    still: 0.2,
    hints: { handsOut: 0.21 },
  }),
)

export const checks: SceneChecks = { planted: [], holds: holding('bike') }
