import type { SceneChecks } from '../checks/types'
import { equipped, onBar, squats } from '../poses'

// The bar rests on the front of the shoulders, on the fingers, with the elbows high.
const BAR = [0.095, 0.05] as const
export const scene = equipped(
  'front-squat',
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      height: 0.4,
      lean: 18,
      over: BAR,
      hands: () => onBar(0.1, 0.1, 0.5, [-1, 0.15, 0]),
    }),
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1, bar: BAR },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
