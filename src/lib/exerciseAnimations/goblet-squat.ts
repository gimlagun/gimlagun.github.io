import type { ExerciseAnimation } from '../exerciseAnimation'

export const gobletSquat: ExerciseAnimation = {
  catalogId: 'goblet-squat',
  frames: 72,
  load: 'kettlebell',
  loadUpright: true,
  // The hands hold the same spot relative to the chest throughout.
  keys: [
    // Standing tall, the kettlebell held against the chest.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.135, 1.25] },
    // Deep squat: elbows inside the knees, chest tall, femur below parallel.
    { t: 0.45, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.047, 0.7] },
    { t: 0.55, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.047, 0.7] },
  ],
}
