import { add, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { feet, lyingSides, onHeel, SPINE, type Pose } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive } from '../stretches'

// The arms stay straight and the heels where they are: from sitting to one line from shoulders to heels.
const [LEG, WRIST, WIDE] = [0.828, 0.045, 0.21]
const ARM = Math.sqrt(0.5385 ** 2 - (WIDE - SHOULDER) ** 2)
const on = lyingSides((side) => onHeel({ ball: [0.1, side * 0.09, 0], toward: 180 }, 62))
/** Between the two ankles. */
const ankle: V3 = [on.L.ankle[0], 0, on.L.ankle[2]]
/** The slope of the body in line, with the shoulders right over the hands. */
const TOP = Math.asin((WRIST + ARM - ankle[2]) / (LEG + SPINE))
const HAND_X = ankle[0] - (LEG + SPINE) * Math.cos(TOP)
const SIT = Math.asin((0.118 - ankle[2]) / LEG)

const raised = (up: number): Pose => {
  const legs = SIT + (TOP - SIT) * up
  const hip = add(ankle, [-Math.cos(legs), 0, Math.sin(legs)], LEG)
  // The shoulders are as far from the hips as the spine is long, and from the hands as the arms are.
  const [x, z] = [HAND_X - hip[0], WRIST - hip[2]]
  const far = Math.hypot(x, z)
  const share = (SPINE ** 2 - ARM ** 2 + far ** 2) / (2 * far * SPINE)
  const angle = Math.atan2(z, x) - Math.acos(Math.max(-1, Math.min(1, share)))
  const turn = { yaw: 180, pitch: 90 - (angle < 0 ? angle + 2 * Math.PI : angle) / RAD }
  return {
    hip,
    pelvis: turn,
    chest: turn,
    ...feet(on),
    knees: [0, 0, 1],
    hands: lyingSides((side): V3 => [HAND_X, side * WIDE, WRIST]),
    elbows: lyingSides((side) => [-1, side * 0.4, 0]),
  }
}
const HOLD: Part = [0.26, 0.7]
const movement: Movement = {
  fingers: [1, 0, 0],
  keys: dense(60, (t) =>
    raised(
      alive(
        ease(
          [
            [0.04, 0],
            [0.24, 1],
            [0.72, 1],
            [0.96, 0],
          ],
          t,
        ),
        t,
        HOLD,
      ),
    ),
  ),
}

export const scene = authored(movement, {
  camera: { yaw: -28, pitch: 12 },
  still: 0.45,
  parts: heldDuring(HOLD, 4),
})

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }, { point: 'heelL' }, { point: 'heelR' }],
  holds: [],
}
