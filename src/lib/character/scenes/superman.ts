import { add, frameOf, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { feet, type Foot, type Pose } from '../poses'
import { authored } from '../scene'
import { kneelingSides } from './nordic-curl'

/** Face down in one line, arms ahead. `lift` floats the arms, the chest and the legs off the floor. */
export function faceDown(lift: number): Pose {
  const hip: V3 = [0, 0, 0.115]
  const [pelvis, chest] = [{ pitch: 89 - 2 * lift }, { pitch: 87 - 11 * lift }]
  const [low, high] = [frameOf(pelvis).u, frameOf(chest).u]
  const neck = add(add(hip, low, 0.23), high, 0.23)
  const legs = (-3 + 10 * lift) * RAD
  const along: V3 = [Math.cos(legs), 0, Math.sin(legs)]
  const sole: V3 = [-Math.sin(legs), 0, Math.cos(legs)]
  const foot = (side: 1 | -1): Foot => {
    const ankle = add([hip[0], side * 0.1, hip[2]], along, 0.828)
    return { at: ankle, toes: along, instep: add([0, 0, 0], sole, -1), heel: 0, ankle }
  }
  const arms = (-9 + 18 * lift) * RAD
  const reach: V3 = [-Math.cos(arms), 0, Math.sin(arms)]
  return {
    hip,
    pelvis,
    chest,
    // At the floor.
    face: { pitch: 86 - 4 * lift },
    ...feet({ L: foot(-1), R: foot(1) }),
    knees: [0, 0, -1],
    hands: kneelingSides((side) => add([neck[0], side * (SHOULDER + 0.07), neck[2]], reach, 0.534)),
    elbows: kneelingSides((side) => [0, side, 0.2]),
  }
}

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(32, (t) =>
    faceDown(
      ease(
        [
          [0.05, 0],
          [0.35, 1],
          [0.55, 1],
          [0.95, 0],
        ],
        t,
      ),
    ),
  ),
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 24 }, still: 0.45 })

export const checks: SceneChecks = { planted: [{ point: 'hip' }], holds: [] }
