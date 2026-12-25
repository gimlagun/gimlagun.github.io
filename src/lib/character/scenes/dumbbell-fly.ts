import { lerp, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dumbbell } from '../equipment/weights'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { authored } from '../scene'
import {
  both,
  CAMERA,
  flatBench,
  holding,
  lying,
  onBench,
  onItsBench,
  repetition,
  TORSO,
} from './bench-press'

// One soft bend in the elbows all along: only the shoulders open, from together over the chest to
// level with it. The palms face each other, so the dumbbells point from head to feet.
const body = lying()
const SOFT = 0.52
const [TOGETHER, OPEN] = [-10, 86]
const movement: Movement = {
  keys: dense(36, (t) => {
    const angle = (TOGETHER + (OPEN - TOGETHER) * repetition(t)) * RAD
    const [out, up] = [Math.sin(angle), Math.cos(angle)]
    return {
      ...body,
      hands: both((side): V3 => [
        body.hip[0] - TORSO + 0.03,
        side * (SHOULDER + SOFT * out),
        body.hip[2] + SOFT * up,
      ]),
      elbows: both((side): V3 => [0.2, side * up, -out]),
    }
  }),
  gear: ({ arms }) =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbell(lerp(arms[k].end, arms[k].tip, 0.5), [1, 0, 0]).map((item) => ({
        ...item,
        name: `dumbbell${k}`,
      })),
    ),
}

export const scene = onBench(authored(movement, { camera: CAMERA, still: 0.4 }), flatBench())

export const checks: SceneChecks = {
  planted: onItsBench,
  holds: holding('dumbbellL', 'dumbbellR'),
}
