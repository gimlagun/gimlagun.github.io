import type { SceneChecks } from '../checks/types'
import { dense, ease, prone, wings } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

const movement: Movement = {
  keys: dense(18, (t) => {
    const pull = ease(
      [
        [0, 0],
        [0.4, 1],
        [0.6, 1],
      ],
      t,
    )
    return { ...prone, hands: wings(10 + 62 * pull, 0.54 - 0.34 * pull) }
  }),
}

export const scene = authored(movement, { camera: { yaw: 22, pitch: 38 }, still: 0.5 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'kneeL' }, { point: 'kneeR' }],
  holds: [],
  accepted: [
    {
      rule: 'floor',
      parts: ['shinL', 'shinR', 'thighL', 'thighR'],
      upTo: 3,
      why: 'The legs bend slightly and the knees sink.',
      todo: true,
    },
  ],
}
