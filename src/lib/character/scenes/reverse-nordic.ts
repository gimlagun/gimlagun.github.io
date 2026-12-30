import { add, frameOf } from '../body'
import type { SceneChecks } from '../checks/types'
import { mat } from '../equipment/furniture'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { kneeling, SPINE } from '../poses'
import { authored } from '../scene'

// One line from the knees to the head, back until the hips are just above the heels.
const FAR = 57
const movement: Movement = {
  grips: true,
  keys: dense(54, (t) => {
    const back = ease(
      [
        [0.03, 0],
        [0.52, FAR],
        [0.6, FAR],
        [0.95, 0],
      ],
      t,
    )
    const pose = kneeling(-back)
    const { f, u } = frameOf(pose.chest)
    const neck = add(pose.hip, u, SPINE)
    // Crossed: each hand near the other shoulder.
    const hand = (y: number, ahead: number, up: number) =>
      add(add(add(neck, f, ahead), u, up), [0, y, 0])
    const elbow = (side: 1 | -1) => add(add([0, side * 0.8, 0], u, -1), f, 0.5)
    return {
      ...pose,
      face: { pitch: -back * 0.75 },
      hands: { L: hand(0.08, 0.175, -0.09), R: hand(-0.08, 0.135, -0.15) },
      elbows: { L: elbow(-1), R: elbow(1) },
    }
  }),
  gear: () => [mat],
}

export const scene = authored(movement, { camera: { yaw: 30, pitch: 10 }, still: 0.56, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'kneeL', on: 'mat' },
    { point: 'kneeR', on: 'mat' },
    { point: 'ankleL', on: 'mat' },
    { point: 'ankleR', on: 'mat' },
  ],
  holds: [],
}
