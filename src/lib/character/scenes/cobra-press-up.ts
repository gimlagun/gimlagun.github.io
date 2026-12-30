import type { SceneChecks } from '../checks/types'
import { dense, ease, prone } from '../keys'
import { feet, onLaces, sides } from '../poses'
import { authored } from '../scene'
import { headFollows } from '../stretches'

// Hands beside the chest. The back bends up from the top while the hips stay on the floor, and the elbows keep
// a bend.
export const scene = headFollows(
  authored(
    {
      fingers: [-1, 0, 0],
      keys: dense(36, (t) => {
        const up = ease(
          [
            [0.04, 0],
            [0.4, 1],
            [0.55, 1],
            [0.94, 0],
          ],
          t,
        )
        return {
          ...prone,
          ...feet(sides((side) => onLaces({ ball: [1, side * 0.12, 0], toward: 180 }))),
          pelvis: { pitch: 90 - 6 * up },
          chest: { pitch: 88 - 46 * up },
          face: { pitch: 92 - 52 * up },
          hands: sides((side) => [-0.23, side * 0.27, 0.045]),
          elbows: sides((side) => [1, side * 0.5, 0.8 - 0.8 * up]),
        }
      }),
    },
    { camera: { yaw: 28, pitch: 12 }, still: 0.47, reps: 1 },
  ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'hip' },
    { point: 'ankleL' },
    { point: 'ankleR' },
  ],
  holds: [],
}
