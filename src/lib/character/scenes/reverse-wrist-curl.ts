import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import {
  CURL,
  dumbbellAt,
  FOREARMS_REST,
  forearmsOnThighs,
  inPalm,
  raised,
  seatBench,
  withWrists,
} from '../curls'
import { ease } from '../keys'
import { authored } from '../scene'

// Palms down and forearms still on the thighs. The dumbbells hang under the closed hands, and the knuckles
// come up as high as they go, a little less far than in the wrist curl.
const [LOW, HIGH] = [-60, 52]
const camera = { yaw: 2, pitch: 3 }

export const scene = withWrists(
  authored(
    { keys: [{ t: 0, ...forearmsOnThighs() }], gear: () => seatBench },
    { camera, still: 0.38, reps: 1 },
  ),
  (arm, t) => ({ way: raised(arm, LOW + (HIGH - LOW) * ease(CURL, t)), long: 0.095 }),
  (body) =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbellAt(camera, body, k, {
        grip: inPalm(body.arms[k], 'down', { off: 0.045 }),
        size: 0.6,
      }),
    ),
)

export const checks: SceneChecks = {
  planted: [...FOREARMS_REST, { point: 'hip', on: 'bench' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
