import type { SceneChecks } from '../checks/types'
import { equipped, onBar, squats } from '../poses'
import type { CharacterScene } from '../scene'

// Both bells racked: fists near the chin, the bells on the outside of the forearms, elbows by the ribs.
const racked = equipped(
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
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1 },
)

// The fists close around the handles, so the hands cover them all loop long.
export const scene: CharacterScene = {
  ...racked,
  body: (t) => {
    const body = racked.body(t)
    return {
      ...body,
      gear: body.gear?.map((item) => (item.kind === 'band' ? { ...item, back: 0.06 } : item)),
    }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'kettlebellL' },
    { hand: 'R', what: 'kettlebellR' },
  ],
}
