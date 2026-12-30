import { lerp, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bridge, headDown, lyingSides, onHeel } from '../poses'
import { authored } from '../scene'

// The heels slide on towels, slowly out until the legs are nearly straight and back in to the hips.
const TOWEL = 0.015
const [IN, OUT] = [0.2, 0.78]
const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(36, (t) => {
    const out = ease(
      [
        [0.04, 0],
        [0.52, 1],
        [0.58, 1],
        [0.94, 0],
      ],
      t,
    )
    const x = IN + (OUT - IN) * out
    const on = lyingSides((side) =>
      onHeel({ ball: [x + 0.1, side * 0.11, TOWEL], toward: 180 }, 26),
    )
    return bridge(on, 1, { arch: 9 * out ** 2 }).pose
  }),
  gear: ({ legs }) =>
    [legs.L, legs.R].map(({ shoe }): Gear => {
      const heel = lerp(shoe[1] as V3, shoe[6] as V3, 0.5)
      return {
        kind: 'box',
        min: [heel[0] - 0.09, heel[1] - 0.075, 0.004],
        max: [heel[0] + 0.15, heel[1] + 0.075, TOWEL],
        tone: 'light',
        // Under everything.
        back: 3,
        name: 'towel',
      }
    }),
}

export const scene = headDown(
  authored(movement, { camera: { yaw: 26, pitch: 14 }, still: 0.55, reps: 1 }),
)

// The feet slide with their towels: that is the exercise.
export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }, { point: 'head' }],
  holds: [],
}
