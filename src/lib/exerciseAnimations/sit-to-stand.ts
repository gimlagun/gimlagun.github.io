import type { ExerciseAnimation } from '../exerciseAnimation'

export const sitToStand: ExerciseAnimation = {
  catalogId: 'sit-to-stand',
  frames: 96,
  props: [{ kind: 'box', at: [0.36, 0], height: 0.42, width: 0.42 }],
  keys: [
    // Sitting tall on the front of the seat, arms reaching ahead.
    { t: 0.0, hip: [0.3, 0.5], lean: [2, 0], feet: [-0.04, 0.09], hands: [-0.2, 0.92] },
    // Lean until the shoulders are over the feet, then stand.
    { t: 0.2, hip: [0.28, 0.5], lean: [34, 4], hands: [-0.48, 0.86] },
    { t: 0.48, hip: [-0.04, 0.92], lean: [0, 0], hands: [-0.54, 1.3] },
    { t: 0.58 },
    // Sit back down under control.
    { t: 0.88, hip: [0.28, 0.5], lean: [32, 4], hands: [-0.48, 0.86] },
  ],
}
