import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { dumbbells } from '../poses'
import { authored } from '../scene'
import { onBench, pressing } from './bench-press'
import { lowDumbbells } from './dumbbell-floor-press'
import { onFloor, onTheFloor, pausedRepetition } from './floor-press'

// The near arm works. The other one rests on the floor out to the side, where the body does not hide it.
const hands = pressing(onFloor, { ...lowDumbbells, wide: [0.35, 0.21] })
const REST: V3 = [-0.2, 0.62, 0.045]
const movement: Movement = {
  fingers: [0.5, 1, 0],
  keys: dense(36, (t) => {
    const press = hands(pausedRepetition(t))
    const { R: elbow } = press.elbows as Record<'L' | 'R', V3>
    return {
      ...onFloor,
      hands: { L: REST, R: press.hands.R },
      elbows: { L: [0, 1, -0.3], R: elbow },
    }
  }),
  gear: (limbs) => dumbbells([0, 1, 0])(limbs).filter(({ name }) => name === 'dumbbellR'),
}

export const scene = onBench(
  authored(movement, { camera: { yaw: 40, pitch: 28 }, still: 0.25 }),
  [],
)

export const checks: SceneChecks = {
  planted: [...onTheFloor, { point: 'handL' }, { point: 'elbowR', from: 0.43, to: 0.57 }],
  holds: [{ hand: 'R', what: 'dumbbellR' }],
}
