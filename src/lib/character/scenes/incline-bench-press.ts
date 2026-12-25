import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped } from '../poses'
import {
  holding,
  INCLINE_CAMERA,
  inclineBench,
  lying,
  onBench,
  onItsBench,
  pressing,
  repetition,
} from './bench-press'

// The bar comes down to the upper chest.
const INCLINE = 30
const body = lying({ incline: INCLINE })
const hands = pressing(body, { low: [0.137, 0.09], wide: [0.31, 0.31], elbows: [0.7, 1, -1] })

export const scene = onBench(
  equipped(
    'incline-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: INCLINE_CAMERA, still: 0.25 },
  ),
  inclineBench(body.hip, INCLINE),
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('barbell') }
