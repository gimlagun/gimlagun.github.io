import type { SceneChecks } from '../checks/types'
import { dense, ease, prone, wings } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

const movement: Movement = {
  keys: dense(24, (t) => ({
    ...prone,
    hands: wings(
      ease(
        [
          [0, 12],
          [0.4, 168],
          [0.55, 168],
        ],
        t,
      ),
      0.54,
    ),
  })),
}

export const scene = authored(movement, { camera: { yaw: 22, pitch: 38 }, still: 0.45 })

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
