import type { SceneChecks } from '../checks/types'
import { add, frameOf, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import type { Foot, Pose } from '../poses'
import { feet } from '../poses'
import { authored } from '../scene'

// The legs stay on the pad in one line, and the torso folds over its top edge until it hangs, then
// comes up to that line and no farther. The pad ends below the hips, or the belly would fold into
// it. The mannequin's chair has nothing for the feet: here they stand on a plate, with a roller behind
// the ankles.
const HIP: V3 = [0, 0, 0.85]
const LINE = 49
const legs = frameOf({ pitch: LINE })
const foot = (y: number): Foot => {
  const ankle = add([0, y, HIP[2]], legs.u, -0.822)
  return { at: ankle, toes: legs.f, instep: legs.u, heel: 0, ankle }
}
const fold = (lean: number): Pose => {
  const turn = { pitch: lean }
  const { f, u } = frameOf(turn)
  const neck = add(HIP, u, 0.46)
  // Crossed: each hand near the other shoulder. The left side is toward the viewer.
  const hand = (y: number, ahead: number, up: number) =>
    add(add(add(neck, f, ahead), u, up), [0, y, 0])
  const elbow = (side: 1 | -1) => add(add([0, side * 0.8, 0], u, -1), f, 0.5)
  return {
    hip: HIP,
    pelvis: turn,
    chest: turn,
    face: { pitch: lean - 8 },
    ...feet({ L: foot(-0.1), R: foot(0.1) }),
    knees: legs.f,
    hands: { L: hand(0.08, 0.175, -0.09), R: hand(-0.08, 0.135, -0.15) },
    elbows: { L: elbow(-1), R: elbow(1) },
  }
}

const ankles = add(HIP, legs.u, -0.822)
const onPlate = (ahead: number) => add(add(ankles, legs.u, -0.1), legs.f, ahead)
const roller = add(add(ankles, legs.u, 0.075), legs.f, -0.078)
/** On the pad, this far down the legs from the hips. */
const onPad = (down: number, under = 0) => add(add(HIP, legs.u, -down), legs.f, 0.128 + under)
const post = (down: number): Gear => {
  const top = onPad(down, 0.05)
  return { kind: 'rod', a: [top[0], 0, 0.022], b: top, r: 0.022, name: 'frame' }
}
const chair: Gear[] = [
  {
    kind: 'slab',
    a: onPad(0.1),
    b: onPad(0.38),
    across: [0, 1, 0],
    wide: 0.32,
    thick: 0.07,
    // It covers the far thigh.
    back: -0.07,
    name: 'pad',
  },
  post(0.17),
  post(0.31),
  {
    kind: 'slab',
    a: onPlate(-0.09),
    b: onPlate(0.17),
    across: [0, 1, 0],
    wide: 0.36,
    thick: 0.024,
    tone: 'light',
    name: 'plate',
  },
  { kind: 'rod', a: [0.02, 0, 0.022], b: [0.78, 0, 0.022], r: 0.022, name: 'frame' },
  { kind: 'rod', a: onPlate(0.05), b: [0.66, 0, 0.022], r: 0.022, name: 'frame' },
  {
    kind: 'rod',
    a: add(roller, [0, 1, 0], -0.19),
    b: add(roller, [0, 1, 0], 0.19),
    r: 0.04,
    name: 'roller',
  },
  { kind: 'rod', a: onPlate(-0.08), b: roller, r: 0.016, name: 'frame' },
]

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) =>
    fold(
      ease(
        [
          [0, LINE],
          [0.45, 138],
          [0.53, 138],
          [0.92, LINE],
        ],
        t,
      ),
    ),
  ),
  gear: () => chair,
}

export const scene = authored(movement, { camera: { yaw: 32, pitch: 10 }, still: 0.25, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'hip', on: 'pad' },
    { point: 'footL', on: 'plate' },
    { point: 'footR', on: 'plate' },
  ],
  holds: [],
}
