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

// Palms up and forearms still on the thighs. The hands hang past the knees with the dumbbells down in the
// open fingers, then close and curl up as far as they go.
const [LOW, HIGH] = [-55, 62]
const camera = { yaw: 2, pitch: 3 }
const up = (t: number) => ease(CURL, t)
/** From the wrist to the handle: it rolls to the fingers and back. */
const reach = (t: number) => 0.06 + 0.03 * (1 - Math.min(1, up(t) / 0.35)) ** 2

export const scene = withWrists(
  authored(
    { keys: [{ t: 0, ...forearmsOnThighs() }], gear: () => seatBench },
    { camera, still: 0.38, reps: 1 },
  ),
  (arm, t) => ({ way: raised(arm, LOW + (HIGH - LOW) * up(t)), long: reach(t) + 0.035 }),
  (body, t) =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbellAt(camera, body, k, {
        grip: inPalm(body.arms[k], 'up', { reach: reach(t), off: 0.045 }),
        size: 0.6,
      }),
    ),
)

export const checks: SceneChecks = {
  planted: [...FOREARMS_REST, { point: 'hip', on: 'bench' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
