import type { SceneChecks } from '../checks/types'
import { cross, sub, unit } from '../body'
import { dumbbell } from '../equipment/weights'
import { dense, ease, prone, wings } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const bent = ease(
      [
        [0, 0],
        [0.53, 0],
        [0.66, 1],
        [0.86, 1],
      ],
      t,
    )
    const angle = ease(
      [
        [0, 38],
        [0.2, 38],
        [0.33, 90],
        [0.53, 90],
        [0.66, 55],
        [0.86, 55],
      ],
      t,
    )
    return { ...prone, hands: wings(angle, 0.54 - 0.21 * bent, 0.2) }
  }),
  gear: ({ arms }) =>
    (['L', 'R'] as const).flatMap((k) => {
      const { mid, end } = arms[k]
      const across = unit(cross(sub(end, mid), [0, 0, 1]))
      return dumbbell(end, across).map((item) => ({ ...item, name: `dumbbell${k}` }))
    }),
}

export const scene = authored(movement, { camera: { yaw: 22, pitch: 38 }, still: 0.1 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'kneeL' }, { point: 'kneeR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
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
