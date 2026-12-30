import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { onTheFloor } from '../checks/lying'
import { REST_ON_FLOOR, dense, repetition } from '../keys'
import { dumbbells, lyingOnFloor, onBench, pressing } from '../poses'

// The near arm works. The other one rests on the floor out to the side, where the body does not hide it.
const onFloor = lyingOnFloor()
const hands = pressing(onFloor, { low: [0.235, 0.19], wide: [0.35, 0.21] })
const REST: V3 = [-0.4, 0.68, 0.045]
const movement: Movement = {
  fingers: [0.5, 1, 0],
  keys: dense(36, (t) => {
    const press = hands(repetition(t, REST_ON_FLOOR))
    const { R: elbow } = press.elbows as Record<'L' | 'R', V3>
    return {
      ...onFloor,
      hands: { L: REST, R: press.hands.R },
      elbows: { L: [1, 0, 0.1], R: elbow },
    }
  }),
  gear: (limbs) => dumbbells([0, 1, 0])(limbs).filter(({ name }) => name === 'dumbbellR'),
}

export const scene = onBench(
  authored(movement, { camera: { yaw: 40, pitch: 28 }, still: 0.25, reps: 1, shows: 'right' }),
  [],
)

export const checks: SceneChecks = {
  planted: [...onTheFloor, { point: 'handL' }, { point: 'elbowR', from: 0.43, to: 0.57 }],
  holds: [{ hand: 'R', what: 'dumbbellR' }],
}
