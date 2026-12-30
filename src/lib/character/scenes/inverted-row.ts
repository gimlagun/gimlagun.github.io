import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { lyingSides } from '../poses'
import { elbowsBack, lowBar, rowed, underBar } from '../rows'
import { authored } from '../scene'

// Straight from the heels to the head under a low bar. The arms pull the chest up to it.
const GRIP = 0.28
const { bar, pose } = underBar({ out: GRIP })
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const { body } = pose(rowed(t))
    const elbows = elbowsBack(body.chest, 0.6)
    return {
      ...body,
      hands: lyingSides((side) => [bar[0], side * GRIP, bar[2]]),
      // The left side is the far one.
      elbows: { L: elbows.R, R: elbows.L },
    }
  }),
  gear: () => lowBar(bar, GRIP + 0.05),
}

export const scene = authored(movement, { camera: { yaw: 32, pitch: 12 }, still: 0.42, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'heelL' }, { point: 'heelR' }],
  holds: holding('bar'),
}
