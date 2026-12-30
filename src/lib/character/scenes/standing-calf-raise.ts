import { calfRaised, onStep, step, toesOnStep } from '../ankles'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { atSides, dumbbells } from '../poses'
import { authored } from '../scene'

// The balls of the feet stay on the edge of a step, with a dumbbell at each side. The heels sink below it and
// rise as high as they go, on straight legs.
const raising = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(40, (t) => {
      const { hip, legs } = onStep(calfRaised(t))
      return { hip, pelvis: {}, chest: {}, ...legs, ...atSides(0, 0.29) }
    }),
    gear: (body) => [step, ...dumbbells()(body)],
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.46, reps: 1 },
)
export const scene = toesOnStep(raising, ['L', 'R'])

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', on: 'step' },
    { point: 'ballR', on: 'step' },
  ],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
