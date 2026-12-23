import type { ExerciseAnimation } from '../exerciseAnimation'

export const inchworm: ExerciseAnimation = {
  catalogId: 'inchworm',
  frames: 96,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    // Hinge with the arms hanging: the hands stay under the shoulders
    // instead of dropping faster than the torso folds.
    { t: 0.06, hip: [0.03, 0.86], lean: [30, 20], hands: [-0.1, 0.75] },
    { t: 0.12, hip: [0.06, 0.8], lean: [60, 40], hands: [-0.3, 0.34] },
    { t: 0.24, hip: [0, 0.62], lean: [75, 15], hands: [-0.5, 0.16] },
    { t: 0.34, hip: [-0.28, 0.52], lean: [80, 0], hands: [-0.75, 0.06] },
    { t: 0.44, hip: [-0.68, 0.5], lean: [78, 0], hands: [-1.13, 0.06] },
    { t: 0.52, hip: [-0.68, 0.5], lean: [78, 0], hands: [-1.13, 0.06] },
    { t: 0.62, hip: [-0.28, 0.52], lean: [80, 0], hands: [-0.75, 0.06] },
    { t: 0.72, hip: [0, 0.62], lean: [75, 15], hands: [-0.5, 0.16] },
    { t: 0.84, hip: [0.06, 0.8], lean: [60, 40], hands: [-0.3, 0.34] },
    // The hands swing up with the torso as it stands instead of staying low
    // while the shoulders rise out of reach.
    { t: 0.92, hip: [0.03, 0.86], lean: [30, 20], hands: [-0.05, 0.78] },
  ],
}
