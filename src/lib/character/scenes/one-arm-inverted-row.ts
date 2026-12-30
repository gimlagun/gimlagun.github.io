import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { elbowsBack, lowBar, onTrunk, rowed, underBar } from '../rows'
import { authored } from '../scene'

// The inverted row on the near arm alone, with the other hand on the belly and the feet apart.
const GRIP = 0.13
const { bar, pose } = underBar({ out: GRIP, wide: 0.3 })
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const { neck, body } = pose(rowed(t))
    return {
      ...body,
      hands: {
        L: onTrunk(neck, body.chest, { forward: 0.135, down: 0.28, out: 0.02 }),
        R: [bar[0], -GRIP, bar[2]],
      },
      elbows: { L: [0, 1, 0], R: elbowsBack(body.chest, 0.5).L },
    }
  }),
  gear: () => lowBar(bar, GRIP + 0.05, false),
}

export const scene = authored(movement, {
  camera: { yaw: 38, pitch: 27 },
  still: 0.42,
  reps: 1,
  shows: 'right',
})

export const checks: SceneChecks = {
  planted: [{ point: 'heelL' }, { point: 'heelR' }, { point: 'handL', on: 'torso' }],
  holds: [{ hand: 'R', what: 'bar' }],
}
