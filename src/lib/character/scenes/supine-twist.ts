import type { SceneChecks } from '../checks/types'
import { add, frameOf, RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// On the back: the knees fall to one side and the face looks to the other.
const movement: Movement = {
  keys: dense(32, (t) => {
    const side = ease(
      [
        [0, -76],
        [0.15, -64],
        [0.3, -76],
        [0.5, 76],
        [0.65, 64],
        [0.8, 76],
      ],
      t,
    )
    const pelvis = { yaw: 180, pitch: -90, twist: side * 0.65 }
    const { l } = frameOf(pelvis)
    const knee: V3 = [0, Math.sin(side * RAD), Math.cos(side * RAD)]
    const foot = (k: number) => add(add([0.52, 0, 0.13], knee, 0.38), l, 0.09 * k)
    return {
      hip: [0.09, 0, 0.13],
      pelvis,
      chest: { yaw: 180, pitch: -90, twist: side * 0.12 },
      face: { yaw: 180, pitch: -90, twist: -side * 0.6 },
      hands: { L: [-0.4, 0.69, 0.07], R: [-0.4, -0.69, 0.07] },
      feet: { L: foot(1), R: foot(-1) },
      toes: { L: add([0.35, 0, 0], knee), R: add([0.35, 0, 0], knee) },
      knees: knee,
      instep: [-1, 0, 0],
    }
  }),
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 32 }, still: 0 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'handL' }, { point: 'handR' }],
  holds: [],
  accepted: [
    {
      rule: 'planted',
      parts: ['handL', 'handR'],
      upTo: 4,
      why: 'The hands lie a little above the floor.',
      todo: true,
    },
    {
      rule: 'floor',
      parts: ['thighL', 'thighR', 'torso'],
      upTo: 5,
      why: 'The lower hip and thigh sink as the knees drop.',
      todo: true,
    },
  ],
}
