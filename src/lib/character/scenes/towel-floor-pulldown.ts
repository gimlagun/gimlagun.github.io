import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, RAD, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { faceDown, sides } from '../poses'
import { authored } from '../scene'

// The palms stay on the bare floor and the body slides ahead on its towel, until the shoulders are
// at the hands and the elbows at the ribs. Then the arms push it back, slowly.
const TOWEL = 0.02
const HAND_X = -0.72
/** From the wrists back to the shoulders, with straight arms and pulled in. */
const [FAR, NEAR] = [0.511, 0.03]
const hands = sides((side): V3 => [HAND_X, side * 0.3, 0.045])
const lying = faceDown()
const NECK_X = -0.46
/** Knees bent, so that the feet do not brake. */
const [THIGH, SHIN] = [-3 * RAD, 68 * RAD]
const HIP_UP = lying.hip[2] + TOWEL
const ankles = sides((side): V3 => [
  MANNEQUIN.thigh * Math.cos(THIGH) + MANNEQUIN.shin * Math.cos(SHIN),
  side * (HIP - 0.01),
  HIP_UP + MANNEQUIN.thigh * Math.sin(THIGH) + MANNEQUIN.shin * Math.sin(SHIN),
])

/** How far the body is from where `faceDown` has it. */
const slide = (t: number) => {
  const pulled = ease(
    [
      [0.04, 0],
      [0.4, 1],
      [0.48, 1],
      [0.97, 0],
    ],
    t,
  )
  return { pulled, x: HAND_X + FAR + (NEAR - FAR) * pulled - NECK_X }
}

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(42, (t) => {
    const { pulled, x } = slide(t)
    return {
      ...lying,
      face: { pitch: 76 },
      hip: [x, 0, HIP_UP],
      feet: { L: add(ankles.L, [x, 0, 0]), R: add(ankles.R, [x, 0, 0]) },
      toes: sides((): V3 => [0.75, 0, 0.66]),
      instep: [0.66, 0, -0.75],
      knees: [0.3, 0, -1],
      hands,
      elbows: sides((side) => [0.2 + 0.8 * pulled, side * (1 - 0.7 * pulled), 0]),
    }
  }),
}
const slid = authored(movement, { camera: { yaw: 28, pitch: 22 }, still: 0.44, reps: 1 })

export const scene = {
  ...slid,
  body: (t: number) => {
    const { x } = slide(t)
    const towel: Gear = {
      kind: 'box',
      min: [x - 0.4, -0.23, 0.002],
      max: [x + 0.47, 0.23, TOWEL],
      tone: 'light',
      // Under everything.
      back: 3,
      name: 'towel',
    }
    return { ...slid.body(t), gear: [towel] }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }],
  holds: [],
}
