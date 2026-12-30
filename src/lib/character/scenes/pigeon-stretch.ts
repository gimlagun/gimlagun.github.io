import { add, HIP, lerp, sub, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { onLaces, sides } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, headFollows } from '../stretches'

// The left knee, nearest to the viewer, lies in front with its heel near the other hip and the shin at an
// easy angle. The right leg is straight behind. The hands walk out and the chest sinks over the shin.
const hip: V3 = [0, 0, 0.12]
const KNEE: V3 = [-0.37, -0.215, 0.062]
const ANKLE: V3 = [-0.145, 0.15, 0.052]
const BACK = onLaces({ ball: [0.98, HIP, 0], toward: 180 })
const WRIST = 0.045
const [CLOSE, FAR] = [-0.51, -0.9]

/** One hand steps out and back in two steps, a little later than the other for the right. */
const walked = (t: number, late: number): V3 => {
  const steps: [number, number][] = [
    [0.06 + late, 0],
    [0.15 + late, 0.5],
    [0.24 + late, 0.5],
    [0.33 + late, 1],
    [0.74 + late, 1],
    [0.81 + late, 0.5],
    [0.86 + late, 0.5],
    [0.93 + late, 0],
  ]
  const out = ease(steps, t)
  const lift = 0.05 * Math.sin(Math.PI * ((out * 2) % 1))
  return [CLOSE + (FAR - CLOSE) * out, 0, WRIST + lift]
}

const HOLD: Part = [0.44, 0.73]
export const scene = headFollows(
  authored(
    {
      fingers: [-1, 0, 0],
      keys: dense(60, (t) => {
        const down = alive(
          ease(
            [
              [0.08, 0],
              [0.42, 1],
              [0.75, 1],
              [0.98, 0],
            ],
            t,
          ),
          t,
          HOLD,
        )
        return {
          hip,
          pelvis: { pitch: 34 + 28 * down },
          chest: { pitch: 46 + 31 * down },
          face: { pitch: 30 + 60 * down },
          feet: { L: ANKLE, R: BACK.at },
          toes: { L: [0.35, 0.8, -0.05], R: [1, 0, 0] },
          instep: { L: [-0.8, 0.35, -0.35], R: [0, 0, -1] },
          knees: { L: sub(KNEE, lerp([0, -HIP, hip[2]], ANKLE, 0.5)), R: [0, 0, -1] },
          hands: { L: add(walked(t, 0), [0, -0.25, 0]), R: add(walked(t, 0.05), [0, 0.25, 0]) },
          elbows: sides((side) => [1, side * 0.7, 0]),
        }
      }),
    },
    { camera: { yaw: 22, pitch: 18 }, still: 0.6, shows: 'left', parts: heldDuring(HOLD, 4) },
  ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'kneeL' },
    { point: 'ankleL' },
    { point: 'ankleR' },
    { point: 'handL', from: 0.94, to: 0.05 },
    { point: 'handR', from: 0.99, to: 0.1 },
    { point: 'handL', from: 0.39, to: 0.73 },
    { point: 'handR', from: 0.39, to: 0.78 },
  ],
  holds: [],
  // The chest rests over the front foot.
  touching: [{ parts: ['shoeL', 'torso'], upTo: 5 }],
}
