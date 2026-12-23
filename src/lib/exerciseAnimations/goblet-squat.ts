import type { ExerciseAnimation } from '../exerciseAnimation'

export const gobletSquat: ExerciseAnimation = {
  catalogId: 'goblet-squat',
  frames: 72,
  load: 'kettlebell',
  keys: [
    // Standing tall, the kettlebell held against the chest.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.2, 1.2] },
    // Deep squat: elbows inside the knees, chest tall, femur below parallel.
    { t: 0.45, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.24, 0.98] },
    { t: 0.55, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.24, 0.98] },
  ],
}
