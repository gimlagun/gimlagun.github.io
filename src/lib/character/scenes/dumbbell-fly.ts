import { lerp, RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dumbbell } from '../equipment/weights'
import type { Movement } from '../perform'
import { authored } from '../scene'
import { holding, onItsBench } from '../checks/lying'
import { levelBench } from '../equipment/furniture'
import { dense, repetition } from '../keys'
import { BENCH_CAMERA, SPINE, lying, onBench, lyingSides } from '../poses'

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
      hands: lyingSides((side): V3 => [
        body.hip[0] - SPINE + 0.03,
        side * (SHOULDER + SOFT * out),
        body.hip[2] + SOFT * up,
      ]),
      elbows: lyingSides((side): V3 => [0.2, side * up, -out]),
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

export const scene = onBench(
  authored(movement, { camera: BENCH_CAMERA, still: 0.4, reps: 1 }),
  levelBench(),
)

export const checks: SceneChecks = {
  planted: onItsBench,
  holds: holding('dumbbellL', 'dumbbellR'),
}
