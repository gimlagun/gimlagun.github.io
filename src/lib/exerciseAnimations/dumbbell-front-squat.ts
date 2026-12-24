import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellFrontSquat: ExerciseAnimation = {
  catalogId: 'dumbbell-front-squat',
  frames: 72,
  load: 'dumbbell-end',
  keys: [
    // Standing tall, a dumbbell racked on each shoulder.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.09, 1.34] },
    // Deep squat with the chest tall and the elbows up.
    { t: 0.45, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.07, 0.8] },
    { t: 0.55, hip: [0.16, 0.42], lean: [12, 6], hands: [-0.07, 0.8] },
  ],
}
