import type { SceneChecks } from '../checks/types'
import { equipped, onBar, squats } from '../poses'

// Both bells racked: fists near the chin, the bells on the outside of the forearms, elbows by the ribs.
export const scene = equipped(
  'kettlebell-front-squat',
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      height: 0.4,
      lean: 20,
      over: [0.07, -0.05],
      hands: () => onBar(0.17, 0.02, 0.26, [-0.2, 0.5, -1]),
    }),
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'kettlebellL' },
    { hand: 'R', what: 'kettlebellR' },
  ],
}
