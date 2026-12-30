import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { levelBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { BENCH_CAMERA, equipped, lying, onBench, pressing } from '../poses'
const body = lying()
const hands = pressing(body, { low: [0.137, 0.17], wide: [0.3, 0.3] })

export const scene = onBench(
  equipped(
    'bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: BENCH_CAMERA, still: 0.25, reps: 1 },
  ),
  levelBench(),
)

export const checks: SceneChecks = { planted: onItsBench, holds: holding('barbell') }
