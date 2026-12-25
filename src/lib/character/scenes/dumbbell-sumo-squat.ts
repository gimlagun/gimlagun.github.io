import type { SceneChecks } from '../checks/types'
import { add, lerp } from '../body'
import { dumbbell } from '../equipment/weights'
import { onBar, squats, stance, turned } from '../poses'
import { authored } from '../scene'

// Facing the viewer, to show the wide stance. The arms hang straight and one dumbbell hangs from both
// hands, between the legs.
const keys = squats({
  on: stance({ width: 0.68, toesOut: 38 }),
  height: 0.46,
  lean: 16,
  hands: (_, lean) => onBar(0.16 + 0.006 * lean, -0.45, 0.17, [0.5, 1, 0]),
})
export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: keys.map((key) => turned(key, 90, { handsOnChest: true })),
    gear: ({ arms: { L, R } }) =>
      dumbbell(add(lerp(L.tip, R.tip, 0.5), [0, 0, -0.1]), [0, 0, 1]).map((item) => ({
        ...item,
        name: 'dumbbell',
      })),
  },
  { camera: { yaw: 14, pitch: 9 }, still: 0.5 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'dumbbell' },
    { hand: 'R', what: 'dumbbell' },
  ],
}
