import type { SceneChecks } from '../checks/types'
import { add, frameOf, type V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

// Feet flat. The ball goes from the chest, over the thigh, down beside one hip and back.
const seat = {
  hip: [0, 0, 0.11],
  feet: { L: [-0.69, -0.12, 0.085], R: [-0.69, 0.12, 0.085] },
  toes: { L: [-1, -0.1, 0], R: [-1, 0.1, 0] },
  knees: [-0.3, 0, 1],
} satisfies Partial<Key>
/** `side` is where the ball goes: 1 is the left, nearest to the viewer. */
const twist = (t: number, yaw: number, side: 1 | 0 | -1, ball: V3): Key => {
  const { l } = frameOf({ yaw: yaw * side })
  const at: V3 = [ball[0], ball[1] * -side, ball[2]]
  // The arm that crosses the body keeps its elbow up, clear of the thighs and the belly.
  const near: V3 = [0.7, -0.8 * side, -0.2]
  const crossing: V3 = [-0.27, side, 0.33]
  const elbows =
    side === 0
      ? { L: [0.1, -0.8, -0.6] as V3, R: [0.1, 0.8, -0.6] as V3 }
      : { L: side > 0 ? near : crossing, R: side > 0 ? crossing : near }
  return {
    ...seat,
    t,
    pelvis: { yaw: yaw * side * 0.12, pitch: -28 },
    chest: { yaw: yaw * side, pitch: -25 },
    hands: { L: add(at, l, 0.05), R: add(at, l, -0.05) },
    elbows,
  }
}
const toHip = (t: number, side: 1 | -1): Key[] => [
  twist(t, 0, 0, [-0.115, 0, 0.557]),
  twist(t + 0.12, 34, side, [-0.1, 0.253, 0.528]),
  twist(t + 0.23, 65, side, [0.066, 0.262, 0.236]),
  twist(t + 0.27, 65, side, [0.066, 0.262, 0.236]),
  twist(t + 0.38, 34, side, [-0.1, 0.253, 0.528]),
]
const movement: Movement = { holdsBall: true, keys: [...toHip(0, 1), ...toHip(0.5, -1)] }

export const scene = authored(movement, { camera: { yaw: 74, pitch: 16 }, still: 0.25, reps: 2 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip' }, { point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'ball' },
    { hand: 'R', what: 'ball' },
  ],
}
