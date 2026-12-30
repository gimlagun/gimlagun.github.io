import type { SceneChecks } from '../checks/types'
import { animationOf, converted } from '../scene'

// The bench stands across, behind the shin, with the laces of the back foot on it. The text has no
// dumbbells: the hands rest on the hips.
const lunge = { ...animationOf('bulgarian-split-squat'), load: undefined }
const keys = lunge.keys.map((key) => ({
  ...key,
  hands: [-0.02, (key.hip?.[1] ?? 0) + 0.16] satisfies [number, number],
}))

export const scene = converted(
  { ...lunge, keys },
  {
    camera: { yaw: 32, pitch: 10 },
    still: 0.5,
    reps: 1,
    shows: 'left',
    hints: { handsOut: 0.2, benchAcross: { from: 0.33, to: 0.63, top: 0.413 } },
  },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'ankleR', on: 'bench' },
    { point: 'handL', on: 'torso' },
    { point: 'handR', on: 'torso' },
  ],
  holds: [],
}
