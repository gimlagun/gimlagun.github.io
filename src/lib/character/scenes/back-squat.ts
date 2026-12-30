import type { SceneChecks } from '../checks/types'
import { equipped, onBar, squats } from '../poses'

// The bar rests on the upper back, held just outside the shoulders, and stays close to the middle of the
// feet. At the top the body is one straight line that leans just enough for that.
const BAR = [-0.105, -0.01] as const
export const scene = equipped(
  'back-squat',
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      height: 0.4,
      tall: 6,
      lean: 36,
      over: [-0.08, -0.01],
      hands: () => onBar(-0.095, -0.03, 0.62, [0.5, 0.35, -1]),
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
