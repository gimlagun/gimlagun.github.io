import type { SceneChecks } from '../checks/types'
import { add, RAD, sub, unit } from '../body'
import { dense, ease, prone, wings } from '../keys'
import { heldDumbbell } from '../overhead'
import type { Movement } from '../perform'
import { sides } from '../poses'
import { authored } from '../scene'

// Each letter is a raise of its own, as coaches teach it: up, a hold, and slowly back to the floor.
// The arms change letter down there.
const camera = { yaw: 22, pitch: 38 }
/** Height of the hands: with the dumbbells standing on the floor, and lifted. */
const [DOWN, UP] = [0.135, 0.27]
const THIRD = 1 / 3

const movement: Movement = {
  grips: true,
  keys: dense(72, (t) => {
    const lift = ease(
      [
        [0.02, 0],
        [0.29, 1],
        [0.5, 1],
        [0.86, 0],
        [1, 0],
      ],
      (t % THIRD) / THIRD,
    )
    // Y, T and W, and back to the Y.
    const degrees = ease(
      [
        [0.28, 38],
        [0.34, 90],
        [0.61, 90],
        [0.67, 76],
        [0.94, 76],
        [1, 38],
      ],
      t,
    )
    const bent = ease(
      [
        [0.61, 0],
        [0.67, 1],
        [0.94, 1],
        [1, 0],
      ],
      t,
    )
    return {
      ...prone,
      hands: wings(degrees, 0.52 - 0.2 * bent, DOWN + (UP - DOWN) * lift),
      // Square to the arm, on the side of the feet. In the W they point to the ribs.
      elbows: sides((side) => [Math.sin(degrees * RAD), side * Math.cos(degrees * RAD), 0]),
    }
  }),
  gear: (body) =>
    (['L', 'R'] as const).flatMap((k) => {
      const { mid, end } = body.arms[k]
      // Thumbs up: the handle stands square to the forearm.
      const along = unit(sub(end, mid))
      return heldDumbbell(camera, body, k, add([0, 0, 1], along, -along[2]))
    }),
}

export const scene = authored(movement, { camera, still: 0.14, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'kneeL' }, { point: 'kneeR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
