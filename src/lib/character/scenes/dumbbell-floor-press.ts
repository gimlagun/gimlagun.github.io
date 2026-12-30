import type { SceneChecks } from '../checks/types'
import { holding, onTheFloor } from '../checks/lying'
import { REST_ON_FLOOR, dense, repetition } from '../keys'
import { BENCH_CAMERA, equipped, lyingOnFloor, onBench, pressing } from '../poses'

const onFloor = lyingOnFloor()
const hands = pressing(onFloor, { low: [0.235, 0.19], wide: [0.35, 0.2] })

export const scene = onBench(
  equipped(
    'dumbbell-floor-press',
    { keys: dense(30, (t) => ({ ...onFloor, ...hands(repetition(t, REST_ON_FLOOR)) })) },
    { camera: BENCH_CAMERA, still: 0.25, reps: 1 },
  ),
  [],
)

export const checks: SceneChecks = {
  planted: [
    ...onTheFloor,
    { point: 'elbowL', from: 0.43, to: 0.57 },
    { point: 'elbowR', from: 0.43, to: 0.57 },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
}
