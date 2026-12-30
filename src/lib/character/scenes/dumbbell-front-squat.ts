import type { SceneChecks } from '../checks/types'
import { dumbbells, onBar, squats } from '../poses'
import { authored } from '../scene'

// A dumbbell at each shoulder, palms facing each other, elbows forward.
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      height: 0.4,
      lean: 20,
      over: [0.06, 0],
      hands: () => onBar(0.17, 0.08, 0.44, [-1, 0.2, -0.6]),
    }),
    gear: dumbbells(),
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
