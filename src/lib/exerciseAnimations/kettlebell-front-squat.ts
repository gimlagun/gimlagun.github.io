import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellFrontSquat: ExerciseAnimation = {
  catalogId: 'kettlebell-front-squat',
  frames: 72,
  load: 'kettlebell',
  loadUpright: true,
  keys: [
    // Bells racked at the chest, elbows close to the ribs.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.14, 1.34] },
    // Femur below parallel, chest tall.
    { t: 0.45, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.07, 0.81] },
    { t: 0.55, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.07, 0.81] },
  ],
}
