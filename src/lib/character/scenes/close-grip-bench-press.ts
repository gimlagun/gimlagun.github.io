import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped } from '../poses'
import {
  CAMERA,
  flatBench,
  holding,
  lying,
  onBench,
  onItsBench,
  pressing,
  repetition,
} from './bench-press'

// Hands just inside the shoulders, elbows along the ribs and the bar to the lower chest.
const body = lying()
const hands = pressing(body, { low: [0.137, 0.21], wide: [0.15, 0.15], elbows: [1, 0.25, -1] })

export const scene = onBench(
  equipped(
    'close-grip-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: CAMERA, still: 0.25 },
  ),
  flatBench(),
  0.15,
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('barbell') }
