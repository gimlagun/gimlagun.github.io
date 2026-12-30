import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { allFours } from '../poses'
import { authored } from '../scene'
import { headFollows } from '../stretches'

// The whole spine moves: rounded with the head hanging, then the belly drops and the chest and hips come up.
// The pitches are chosen so that the shoulders stay over the hands.
const base = allFours()
const HANDS = -0.42
const between = (cat: number, cow: number, share: number) => cat + (cow - cat) * share

export const scene = headFollows(
  authored(
    {
      fingers: [-1, 0, 0],
      keys: dense(36, (t) => {
        const cow = ease(
          [
            [0.06, 0],
            [0.46, 1],
            [0.56, 1],
            [0.96, 0],
          ],
          t,
        )
        return {
          ...base,
          pelvis: { pitch: between(45, 104, cow) },
          chest: { pitch: between(102, 62, cow) },
          face: { pitch: between(128, 52, cow) },
          hands: {
            L: [HANDS, base.hands.L[1], base.hands.L[2]],
            R: [HANDS, base.hands.R[1], base.hands.R[2]],
          },
        }
      }),
    },
    { camera: { yaw: 24, pitch: 10 }, still: 0.02, reps: 1 },
  ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'kneeL' },
    { point: 'kneeR' },
    { point: 'ankleL' },
    { point: 'ankleR' },
  ],
  holds: [],
}
