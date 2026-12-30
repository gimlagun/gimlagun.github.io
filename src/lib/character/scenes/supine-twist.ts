import type { SceneChecks } from '../checks/types'
import { add, frameOf, RAD, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'

// On the back: from the middle the knees fall to one side, stay there for a breath and come back, and then to the
// other. The face looks away from them. A hold is on the first side only.
const movement: Movement = {
  keys: dense(48, (t) => {
    const side = ease(
      [
        [0.01, 0],
        [0.17, -76],
        [0.25, -72],
        [0.33, -76],
        [0.49, 0],
        [0.51, 0],
        [0.67, 76],
        [0.75, 72],
        [0.83, 76],
        [0.99, 0],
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

export const scene = authored(movement, {
  camera: { yaw: 28, pitch: 32 },
  still: 0.25,
  shows: 'right',
  parts: { enter: [0, 0.17], work: [0.17, 0.33], exit: [0.33, 0.5], workSeconds: 4 },
})

export const checks: SceneChecks = {
  planted: [
    // The hips roll over from one side to the other in between.
    { point: 'hip', from: 0.18, to: 0.32 },
    { point: 'hip', from: 0.68, to: 0.82 },
    { point: 'handL' },
    { point: 'handR' },
  ],
  holds: [],
}
