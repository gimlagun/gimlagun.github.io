import type { ExerciseAnimation } from '../exerciseAnimation'

export const fastSitToStand: ExerciseAnimation = {
  catalogId: 'fast-sit-to-stand',
  frames: 108,
  props: [{ kind: 'box', at: [0.36, 0], height: 0.42, width: 0.42 }],
  keys: [
    // Sitting tall on the front of the seat, arms reaching ahead.
    { t: 0.0, hip: [0.3, 0.5], lean: [2, 0], feet: [-0.04, 0.09], hands: [-0.2, 0.92] },
    // Lean until the shoulders are over the feet, then drive up fast.
    { t: 0.14, hip: [0.28, 0.5], lean: [34, 4], hands: [-0.48, 0.86] },
    { t: 0.24, hip: [-0.04, 0.92], lean: [0, 0], hands: [-0.54, 1.3] },
    // Stand tall for a moment.
    { t: 0.42 },
    // Sit back down slowly.
    { t: 0.9, hip: [0.28, 0.5], lean: [32, 4], hands: [-0.48, 0.86] },
  ],
}
