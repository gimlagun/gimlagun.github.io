import { RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bothSides, feet, onToes, type Pose } from '../poses'
import { authored } from '../scene'
import { ARM, both, LEG, plantedPressUp, SPINE, WRIST } from './push-up'

/** From the middle to each wrist, and how far the neck goes toward the bent arm. */
const OUT = 0.46
const ASIDE = 0.222
const LOW = 0.172

/** The heels tip along with the body, so that both legs keep their length while it swings aside. */
const standing = (down: number) =>
  both((side) => onToes({ ball: [0.8, side * 0.13, 0], toward: 0 }, 70 + side * 14 * down))
const [ax, , az] = standing(0).L.ankle
const top = WRIST + Math.sqrt(ARM ** 2 - (OUT - SHOULDER) ** 2)
const wrist = ax - (LEG + SPINE) * Math.cos(Math.asin((top - az) / (LEG + SPINE))) + 0.03

/** `down` over the left hand, while the right arm gets straight again. */
function pose(down: number): Pose {
  const long = LEG + SPINE
  const up = Math.asin((top + (LOW - top) * down - az) / long)
  const turn = Math.asin((ASIDE * down) / long)
  const at = (along: number): V3 => [
    ax - along * Math.cos(up) * Math.cos(turn),
    -along * Math.sin(turn),
    az + along * Math.sin(up),
  ]
  const chest = { yaw: turn / RAD, pitch: 90 - up / RAD }
  return {
    hip: at(LEG),
    pelvis: chest,
    chest,
    face: { ...chest, pitch: chest.pitch - 18 },
    ...feet(standing(down)),
    knees: [-0.3, 0, -1],
    hands: both((side) => [wrist, side * OUT, WRIST]),
    elbows: { L: [1, -0.7, 0.4], R: [1, 0.2, 0.4] },
  }
}

const half: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(
    16,
    (t) =>
      pose(
        ease(
          [
            [0, 0],
            [0.24, 1],
            [0.29, 1],
            [0.49, 0],
          ],
          t,
        ),
      ),
    0.5,
  ),
}

export const scene = authored(bothSides(half), {
  camera: { yaw: 74, pitch: 20 },
  still: 0.27,
  reps: 2,
})

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }
