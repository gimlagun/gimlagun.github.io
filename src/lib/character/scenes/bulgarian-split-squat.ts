import type { SceneChecks } from '../checks/types'
import { animationOf, converted } from '../scene'

// The bench stands across, behind the shin, with the laces of the back foot on it.
export const scene = converted(animationOf('bulgarian-split-squat'), {
  camera: { yaw: 32, pitch: 10 },
  still: 0.5,
  hints: { bellsBeside: 0.265, benchAcross: { from: 0.33, to: 0.63, top: 0.413 } },
})

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'ankleR', on: 'bench' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
