import { add, lerp, RAD, unit, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { equipped, type Pose } from '../poses'
import { ARM, LEG, SPINE, WRIST } from './push-up'

// Upside down with the back to the wall, so the left side is the far one.
const sides = <T>(make: (side: 1 | -1) => T): Record<Side, T> => ({ L: make(1), R: make(-1) })
const HANDS: V3 = [-0.16, 0, WRIST]
/** Of the ankles, with the heels against the wall. */
const HEELS = 0.09
const long = LEG + SPINE

/** Straight from the neck up to the heels on the wall. */
export function handstand(neck: V3): Pose {
  const lean = Math.asin((HEELS - neck[0]) / long)
  const at = (along: number): V3 => add(neck, [Math.sin(lean), 0, Math.cos(lean)], along)
  const ankle = at(long)
  const body = { yaw: 180, pitch: 180 + lean / RAD }
  return {
    hip: at(SPINE),
    pelvis: body,
    chest: body,
    feet: sides((side) => [ankle[0], side * 0.08, ankle[2]]),
    toes: sides(() => [-0.5, 0, 0.87]),
    instep: sides(() => [-0.87, 0, -0.5]),
    knees: [-1, 0, 0],
    hands: sides((side) => [HANDS[0], side * 0.24, HANDS[2]]),
    elbows: sides((side) => [-1, side * 0.7, 0]),
  }
}

/** The neck on straight arms, in line with the body. */
export const TOP: V3 = add(
  HANDS,
  unit([HEELS - HANDS[0], 0, Math.sqrt((long + ARM) ** 2 - (HEELS - HANDS[0]) ** 2)]),
  ARM - 0.006,
)
/** The head comes down in front of the fingers: with the hands it makes a tripod. */
const BOTTOM: V3 = [0.01, 0, 0.335]

const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(24, (t) =>
    handstand(
      lerp(
        TOP,
        BOTTOM,
        ease(
          [
            [0, 0],
            [0.47, 1],
            [0.54, 1],
            [0.94, 0],
          ],
          t,
        ),
      ),
    ),
  ),
}

export const scene = equipped('handstand-push-up', movement, {
  camera: { yaw: 55, pitch: 8 },
  still: 0.5,
  reps: 1,
})

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }],
  holds: [],
}
