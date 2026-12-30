import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { levelBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { BENCH_CAMERA, equipped, lying, onBench, pressing } from '../poses'

// Hands just inside the shoulders, elbows along the ribs and the bar to the lower chest.
const body = lying()
const hands = pressing(body, { low: [0.137, 0.21], wide: [0.15, 0.15], elbows: [1, 0.25, -1] })

export const scene = onBench(
  equipped(
    'close-grip-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: BENCH_CAMERA, still: 0.25, reps: 1 },
  ),
  levelBench(),
  0.15,
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('barbell') }
