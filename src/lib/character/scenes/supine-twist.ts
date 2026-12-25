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
    // On its side the body is wider than on its back.
    const high = 0.13 + 0.045 * Math.sin(side * RAD) ** 2
    const foot = (k: number) => add(add([0.52, 0, high], knee, 0.38), l, 0.09 * k)
    return {
      hip: [0.09, 0, high],
      pelvis,
      chest: { yaw: 180, pitch: -90, twist: side * 0.12 },
      face: { yaw: 180, pitch: -90, twist: -side * 0.6 },
      hands: { L: [-0.4, 0.68, 0.045], R: [-0.4, -0.68, 0.045] },
      elbows: { L: [1, 0.2, -0.5], R: [1, -0.2, -0.5] },
      feet: { L: foot(1), R: foot(-1) },
      toes: { L: add([0.35, 0, 0], knee), R: add([0.35, 0, 0], knee) },
      knees: knee,
      instep: [-1, 0, 0],
    }
  }),
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 32 }, still: 0 })

export const checks: SceneChecks = {
  planted: [
    // The hips roll over from one side to the other in between.
    { point: 'hip', from: 0.96, to: 0.34 },
    { point: 'hip', from: 0.46, to: 0.84 },
    { point: 'handL' },
    { point: 'handR' },
  ],
  holds: [],
}
