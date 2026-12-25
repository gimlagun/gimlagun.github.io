import { add, frameOf, HIP, lerp, SHOULDER, sub, type Gear, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { feet, onLaces, type Pose } from '../poses'
import { authored } from '../scene'

export const SPINE = 0.46
const THIGH = 0.4
/** Thickness of the mat, and the middle of a knee that rests on it. */
export const MAT = 0.02
const KNEE = MAT + 0.058
export const kneelingSides = <T>(make: (side: 1 | -1) => T): Record<Side, T> => ({
  L: make(-1),
  R: make(1),
})

/** On the knees, in one line from there to the head, leaning forward by `lean` degrees. */
export function kneeling(lean: number): Omit<Pose, 'hands'> {
  const turn = { pitch: lean }
  return {
    hip: add([0, 0, KNEE], frameOf(turn).u, THIGH),
    pelvis: turn,
    chest: turn,
    // The shins and the laces lie on the mat.
    ...feet(
      kneelingSides((side) => onLaces({ ball: [0.53, side * HIP, MAT - 0.02], toward: 180 })),
    ),
    knees: [-1, 0, -1],
  }
}
export const mat: Gear = {
  kind: 'box',
  min: [-0.17, -0.27, 0],
  max: [0.7, 0.27, MAT],
  tone: 'light',
  // Under everything.
  back: 3,
  name: 'mat',
}
export const onMat: SceneChecks['planted'] = [
  { point: 'kneeL', on: 'mat' },
  { point: 'kneeR', on: 'mat' },
  { point: 'ankleL', on: 'mat' },
  { point: 'ankleR', on: 'mat' },
]

// A fixed bar holds the ankles. The hands meet the floor on the way down, the elbows bend until the
// chest is just above it, and the same hands push back up.
const LOW = 82.5
/** While the hands are on the floor: from a lean of about 60 degrees, where straight arms reach it. */
const [DOWN, UP] = [0.4, 0.76]
const hands = kneelingSides((side): V3 => [-0.8, side * 0.25, 0.045])
const roller: V3 = [0.315, 0, MAT + 0.155]
const bar = (y: number): Gear[] => {
  const end: V3 = [roller[0], y, roller[2]]
  const post: V3 = [0.68, y, roller[2]]
  return [
    { kind: 'rod', a: end, b: post, r: 0.016, name: 'frame' },
    { kind: 'rod', a: post, b: [0.68, y, 0.016], r: 0.016, name: 'frame' },
  ]
}
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(60, (t) => {
    const lean = ease(
      [
        [0.02, 0],
        [0.6, LOW],
        [0.65, LOW],
        [0.97, 0],
      ],
      t,
    )
    const pose = kneeling(lean)
    const { f, u } = frameOf(pose.chest)
    const neck = add(pose.hip, u, SPINE)
    // Ready in front of the chest, then on the floor.
    const reach = ease(
      [
        [0.14, 0],
        [DOWN, 1],
        [UP, 1],
        [0.93, 0],
      ],
      t,
    )
    const ready = (side: 1 | -1) => add(add(add(neck, f, 0.24), u, -0.1), [0, side * 0.2, 0])
    /** On the way to the floor and back, no farther than the arm reaches. */
    const hand = (side: 1 | -1, floor: V3) => {
      const shoulder = add(neck, [0, side * SHOULDER, 0])
      const way = sub(lerp(ready(side), floor, reach), shoulder)
      const far = Math.hypot(...way)
      const most = far < 0.48 ? far : 0.48 + 0.05 * Math.tanh((far - 0.48) / 0.05)
      return reach === 1 ? floor : add(shoulder, way, most / far)
    }
    return {
      ...pose,
      face: { pitch: lean - 14 * (lean / LOW) },
      hands: { L: hand(-1, hands.L), R: hand(1, hands.R) },
      elbows: kneelingSides((side) => add(add([0, side * 0.7, 0], u, -1), f, -0.3)),
    }
  }),
  gear: () => [
    mat,
    {
      kind: 'rod',
      a: add(roller, [0, 1, 0], -0.24),
      b: add(roller, [0, 1, 0], 0.24),
      r: 0.045,
      // It lies on both ankles.
      back: -0.3,
      name: 'roller',
    },
    ...bar(-0.24),
    ...bar(0.24),
  ],
}

export const scene = authored(movement, { camera: { yaw: 30, pitch: 10 }, still: 0.4 })

export const checks: SceneChecks = {
  planted: [
    ...onMat,
    { point: 'handL', from: DOWN, to: UP },
    { point: 'handR', from: DOWN, to: UP },
  ],
  holds: [],
}
