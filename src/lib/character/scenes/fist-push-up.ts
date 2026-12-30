import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { plantedPressUp, pressUp, repetition } from './push-up'

// The push-up on closed fists: the wrists stay above the knuckles, in line with the forearms.
const pose = pressUp({ hands: 0.002 })
const movement: Movement = {
  grips: true,
  keys: dense(24, (t) => pose(repetition(t))),
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.54, reps: 1 })

export const checks: SceneChecks = { planted: plantedPressUp, holds: [] }
