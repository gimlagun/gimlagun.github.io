import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { inclineBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { INCLINE_CAMERA, equipped, lying, onBench, pressing } from '../poses'

// The bar comes down to the upper chest.
const INCLINE = 30
const body = lying({ incline: INCLINE })
const hands = pressing(body, { low: [0.137, 0.09], wide: [0.31, 0.31], elbows: [0.7, 1, -1] })

export const scene = onBench(
  equipped(
    'incline-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: INCLINE_CAMERA, still: 0.25, reps: 1 },
  ),
  inclineBench(body.hip, INCLINE),
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('barbell') }
