import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandSquat: ExerciseAnimation = {
  catalogId: 'band-squat',
  frames: 72,
  band: true,
  keys: [
    // Standing on the band with the hands at the shoulders.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.13, 1.36] },
    // Femur below parallel, elbows up.
    { t: 0.45, hip: [0.16, 0.42], lean: [14, 6], hands: [-0.1, 0.86] },
    { t: 0.55, hip: [0.16, 0.42], lean: [14, 6], hands: [-0.1, 0.86] },
  ],
}
