import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped } from '../poses'
import { CAMERA, holding, onBench, pressing } from './bench-press'
import { onFloor, onTheFloor, pausedRepetition } from './floor-press'

export const lowDumbbells = { low: [0.235, 0.19], wide: [0.35, 0.2] } as const
const hands = pressing(onFloor, lowDumbbells)

export const scene = onBench(
  equipped(
    'dumbbell-floor-press',
    { keys: dense(30, (t) => ({ ...onFloor, ...hands(pausedRepetition(t)) })) },
    { camera: CAMERA, still: 0.25 },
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
