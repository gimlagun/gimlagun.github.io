import type { SceneChecks } from '../checks/types'
import { dumbbell } from '../equipment/weights'
import { add, lerp } from '../body'
import { onBar, squats, stance } from '../poses'
import { authored } from '../scene'

// The text has a dumbbell, held upright under the chin by its upper end. The feet are a bit wider than
// in the other squats.
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      on: stance({ width: 0.44, toesOut: 20 }),
      height: 0.4,
      lean: 20,
      over: [0.09, -0.15],
      hands: () => onBar(0.18, -0.03, 0.13, [0, 0.55, -1]),
    }),
    gear: ({ arms: { L, R } }) =>
      dumbbell(add(lerp(L.end, R.end, 0.5), [-0.02, 0, -0.09]), [0, 0, 1]).map((item) => ({
        ...item,
        name: 'dumbbell',
      })),
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbell' },
    { hand: 'R', what: 'dumbbell' },
  ],
}
