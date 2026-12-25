import { add, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { kneelingSides } from './nordic-curl'
import { faceDown } from './superman'

// The hands stay on their towels and the whole body slides ahead, until they are beside the chest and the
// elbows at the ribs. Then the arms push it back out, slowly.
const TOWEL = 0.015
const HAND_X = -0.72
/** From the wrists back to the shoulders, with straight arms and pulled in. */
const [FAR, NEAR] = [0.507, 0.08]
const hands = kneelingSides((side): V3 => [HAND_X, side * 0.32, TOWEL + 0.04])
const lying = faceDown(0.12)
const NECK_X = -0.46
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(42, (t) => {
    const pulled = ease(
      [
        [0.04, 0],
        [0.4, 1],
        [0.48, 1],
        [0.97, 0],
      ],
      t,
    )
    const x = HAND_X + FAR + (NEAR - FAR) * pulled - NECK_X
    const slid = (p: V3): V3 => add(p, [x, 0, 0])
    return {
      ...lying,
      face: { pitch: 76 },
      hip: slid(lying.hip),
      feet: { L: slid(lying.feet.L), R: slid(lying.feet.R) },
      hands,
      elbows: kneelingSides((side) => [0.2 + 0.8 * pulled, side, 0]),
    }
  }),
  gear: () =>
    [hands.L, hands.R].map(([x, y]): Gear => ({
      kind: 'box',
      min: [x - 0.17, y - 0.09, 0.004],
      max: [x + 0.07, y + 0.09, TOWEL],
      tone: 'light',
      // Under everything.
      back: 3,
      name: 'towel',
    })),
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 22 }, still: 0.44 })

// The body slides over the floor: that is the exercise.
export const checks: SceneChecks = {
  planted: [
    { point: 'handL', on: 'towel' },
    { point: 'handR', on: 'towel' },
  ],
  holds: [],
}
