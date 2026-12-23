import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellSwing: ExerciseAnimation = {
  catalogId: 'kettlebell-swing',
  frames: 36,
  load: 'kettlebell',
  // Hand targets sit past the arm's reach so the elbows stay straight through
  // the whole swing; the IK clamps to the full arm length.
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [5, 0], feet: [0, 0.09], hands: [-0.8, 1.1] },
    { t: 0.45, hip: [0.1, 0.7], lean: [40, 10], hands: [0.3, 0.2] },
    { t: 0.47000000000000003, hip: [0.1, 0.7], lean: [40, 10], hands: [0.3, 0.2] },
  ],
}
