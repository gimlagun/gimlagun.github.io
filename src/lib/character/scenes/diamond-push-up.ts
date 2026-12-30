import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { both, plantedPressUp, pressUp, repetition, withFingers } from './push-up'

// The wrists a little apart and the fingers turned in until they meet, under the chest.
const pose = pressUp({ width: 0.125, ahead: -13, low: 0.212, flare: 25 })
const movement: Movement = { keys: dense(24, (t) => pose(repetition(t))) }

export const scene = withFingers(
  authored(movement, { camera: { yaw: 50, pitch: 14 }, still: 0.54, reps: 1 }),
  both((side) => [-0.7, side * -0.7, 0]),
)

export const checks: SceneChecks = {
  planted: plantedPressUp,
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 3 }],
}
