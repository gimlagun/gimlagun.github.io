import { add, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { ARM, both, plantedPressUp, pressUp, SPINE, WRIST, withShoulders } from './push-up'

/** How far the ribs rise and sink between the shoulder blades. */
const TRAVEL = 0.05
const WIDTH = 0.4

const plank = pressUp({ width: WIDTH, ahead: 0 })(0)
const { hip } = plank
const slope = (90 - (plank.chest.pitch ?? 0)) * RAD
const neck: V3 = add(hip, [-SPINE * Math.cos(slope), 0, SPINE * Math.sin(slope)])
/** 1 with the floor pushed away, -1 with the chest sunk. */
const push = (t: number) =>
  ease(
    [
      [0, 1],
      [0.1, 1],
      [0.52, -1],
      [0.64, -1],
    ],
    t,
  )

const movement: Movement = {
  keys: dense(24, (t) => {
    const up = push(t)
    // Rounded at the top, a little hollow at the bottom, around the line from the hips to the neck.
    const round = 1 + 8 * up
    const line = 90 - Math.asin((neck[2] + TRAVEL * up - hip[2]) / SPINE) / RAD - round / 4
    const chest = { pitch: line + round }
    return { ...plank, pelvis: { pitch: line - round }, chest, face: { pitch: chest.pitch - 18 } }
  }),
}

const joint = WRIST + Math.sqrt(ARM ** 2 - (WIDTH / 2 - SHOULDER) ** 2)
const joints = both((side): V3 => [neck[0], side * SHOULDER, joint])
export const scene = withShoulders(
  authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.05, reps: 1 }),
  joints,
  plank.hands,
  [-1, 0, 0],
)

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }
