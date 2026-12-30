import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { plantedPressUp, pressUp, repetition } from './push-up'

// Hands beside the waist, so the shoulders stay far in front of them all the way down.
const pose = pressUp({ width: 0.46, ahead: -36, low: 0.175, flare: 15, pike: 10 })
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => pose(repetition(t))),
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.02, reps: 1 })

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }
