import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellShoulderPress: ExerciseAnimation = {
  catalogId: 'dumbbell-shoulder-press',
  frames: 60,
  load: 'dumbbell-end',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.16, 1.36] },
    { t: 0.45, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.86] },
    { t: 0.55, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.86] },
  ],
}
