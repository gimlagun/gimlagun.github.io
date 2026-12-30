import type { SceneChecks } from '../checks/types'
import { RAD } from '../body'
import { equipped, onBar, squats } from '../poses'

// A wide grip with locked arms and an upright trunk. The bar stays straight above the neck, and with it
// over the middle of the feet, whatever the lean.
const HIGH = 0.44
export const scene = equipped(
  'overhead-squat',
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      height: 0.4,
      lean: 24,
      over: [0.02, 0],
      hands: (_, lean) =>
        onBar(-HIGH * Math.sin(lean * RAD), HIGH * Math.cos(lean * RAD), 0.95, [0.3, 1, 0]),
    }),
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
