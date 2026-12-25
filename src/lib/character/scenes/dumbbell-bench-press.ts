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

// Lower than a bar can go: until the elbows are level with the bench.
const body = lying()
const hands = pressing(body, { low: [0.185, 0.17], wide: [0.35, 0.2] })

export const scene = onBench(
  equipped(
    'dumbbell-bench-press',
    { keys: dense(30, (t) => ({ ...body, ...hands(repetition(t)) })) },
    { camera: CAMERA, still: 0.25 },
  ),
  flatBench(),
)

export const checks: SceneChecks = {
  planted: onItsBench,
  holds: holding('dumbbellL', 'dumbbellR'),
}
