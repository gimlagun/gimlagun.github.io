import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { equipped } from '../poses'
import { CAMERA, holding, lying, onBench, pressing } from './bench-press'

export const onTheFloor: SceneChecks['planted'] = [
  { point: 'hip' },
  { point: 'back' },
  { point: 'head' },
  { point: 'footL' },
  { point: 'footR' },
]
/** The elbows rest on the floor for a moment, so the pause is longer than on a bench. */
export const pausedRepetition = (t: number) =>
  ease(
    [
      [0.03, 0],
      [0.43, 1],
      [0.57, 1],
      [0.94, 0],
    ],
    t,
  )

export const onFloor = lying({ hip: [0, 0, 0.115], ankles: 0.4, width: 0.3, tuck: 15 })
const hands = pressing(onFloor, { low: [0.235, 0.19], wide: [0.32, 0.32] })

export const scene = onBench(
  equipped(
    'floor-press',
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
  holds: holding('barbell'),
}
