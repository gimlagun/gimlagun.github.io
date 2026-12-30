import type { SceneChecks } from '../checks/types'
import { add, frameOf, RAD, type V3 } from '../body'
import { cableRope, PULL, pulley } from '../cables'
import { mat } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { kneeling, sides, withHead } from '../poses'
import { authored } from '../scene'

// On the knees, facing the pulley and so close to it that the cable only gets longer. The hips stay high
// over the knees and the spine rounds: the pelvis tips a little, the chest a lot and the head most. The
// fists stay beside the head all the way.
const PULLEY: V3 = [-0.36, 0, 2.02]
const camera = { yaw: 30, pitch: 8 }
/** Of the fists, along the head and in front of its middle. */
const [UP, AHEAD] = [0.21, 0.07]
const base = kneeling()

export const scene = withHead(
  authored(
    {
      handsOnChest: true,
      grips: true,
      keys: dense(30, (t) => {
        const rounded = ease(PULL, t)
        const chest = 2 + 88 * rounded
        const bow = 4 + 24 * rounded
        const { f, u } = frameOf({ pitch: chest })
        const [sin, cos] = [Math.sin(bow * RAD), Math.cos(bow * RAD)]
        return {
          ...base,
          pelvis: { pitch: 4 + 24 * rounded },
          chest: { pitch: chest },
          face: { pitch: chest + bow },
          hands: sides((side): V3 => [
            UP * sin + AHEAD * cos,
            -side * 0.155,
            UP * cos - AHEAD * sin,
          ]),
          elbows: sides((side) => add(add([0, side * 0.35, 0], f), u, -0.5)),
        }
      }),
      gear: (body) => [
        mat,
        ...pulley(PULLEY, [-0.74, 0, 0]),
        ...cableRope(camera, body, PULLEY, { aroundHead: true }),
      ],
    },
    { camera, still: 0.45, reps: 1 },
  ),
  ({ neck, face }) => add(neck, face.u, 0.21),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'kneeL', on: 'mat' },
    { point: 'kneeR', on: 'mat' },
    { point: 'handL', on: 'head' },
    { point: 'handR', on: 'head' },
  ],
  holds: [
    { hand: 'L', what: 'rope' },
    { hand: 'R', what: 'rope' },
  ],
}
