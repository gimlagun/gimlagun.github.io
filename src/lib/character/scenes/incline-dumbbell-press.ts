import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { inclineBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { INCLINE_CAMERA, equipped, lying, onBench, pressing } from '../poses'

// Down beside the upper chest, then up and slightly inward.
const INCLINE = 30
const body = lying({ incline: INCLINE })
const hands = pressing(body, { low: [0.185, 0.11], wide: [0.34, 0.19], elbows: [0.7, 1, -1] })

export const scene = onBench(
  equipped(
    'incline-dumbbell-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: INCLINE_CAMERA, still: 0.25, reps: 1 },
  ),
  inclineBench(body.hip, INCLINE),
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('dumbbellL', 'dumbbellR') }
