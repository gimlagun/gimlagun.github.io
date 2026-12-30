import { RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, flat, kneesOver, sides, SPINE, type Pose } from '../poses'
import { authored } from '../scene'
import { dipped } from '../supports'

// Belly up on hands and feet, the hips off the floor. The elbows bend straight back and the whole body
// comes down a little, over hands and feet that stay where they are.
const LEAN = -60
const [HIP_X, HIP_Z] = [-0.16, 0.335]
const DEPTH = 0.13
const HANDS = HIP_X + SPINE * Math.sin(-LEAN * RAD) + 0.02
const turn = { pitch: LEAN }
const on = sides((side) => flat({ ball: [HIP_X - 0.55, side * 0.12, 0], toward: -side * 5 }))

function pose(down: number): Pose {
  const hip: V3 = [HIP_X, 0, HIP_Z - DEPTH * down]
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: LEAN + 44 },
    ...feet(on),
    knees: kneesOver(hip, turn, on),
    hands: sides((side) => [HANDS, side * 0.21, 0.045]),
    elbows: sides((side) => [1, side * 0.15, 0]),
  }
}

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(36, (t) => pose(dipped(t))),
}

export const scene = authored(movement, { camera: { yaw: 32, pitch: 12 }, still: 0.6, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }, { point: 'footL' }, { point: 'footR' }],
  holds: [],
}
