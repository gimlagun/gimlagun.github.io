import type { SceneChecks } from '../checks/types'
import { holding, onItsBench } from '../checks/lying'
import { levelBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { BENCH_CAMERA, equipped, lying, onBench, pressing } from '../poses'

// Lower than a bar can go: until the elbows are level with the bench.
const body = lying()
const hands = pressing(body, { low: [0.185, 0.17], wide: [0.35, 0.2] })

export const scene = onBench(
  equipped(
    'dumbbell-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: BENCH_CAMERA, still: 0.25, reps: 1 },
  ),
  levelBench(),
)

export const checks: SceneChecks = {
  planted: onItsBench,
  holds: holding('dumbbellL', 'dumbbellR'),
}
